import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import type { Context } from 'hono';
import type { AuthContext, Env } from './env';

export const SESSION_COOKIE = 'agropulse_session';
const SESSION_DAYS = 7;
const PBKDF2_ITERATIONS = 100000;

const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function randomBytes(length: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(length));
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return bytesToHex(new Uint8Array(digest));
}

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt as unknown as BufferSource, iterations, hash: 'SHA-256' },
    key,
    256,
  );
  return new Uint8Array(bits);
}

/** PBKDF2-SHA256 with a random salt. Never stores plain-text passwords. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(hash)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  if (!Number.isFinite(iterations) || iterations < 1000) return false;
  try {
    const salt = base64ToBytes(parts[2]);
    const expected = base64ToBytes(parts[3]);
    const actual = await derive(password, salt, iterations);
    if (actual.length !== expected.length) return false;
    let diff = 0;
    for (let i = 0; i < actual.length; i += 1) diff |= actual[i] ^ expected[i];
    return diff === 0;
  } catch {
    return false;
  }
}

function cookieSecure(c: Context): boolean {
  try {
    return new URL(c.req.url).protocol === 'https:';
  } catch {
    return true;
  }
}

export async function startSession(
  c: Context,
  env: Env,
  userType: 'farmer' | 'admin',
  userId: string,
): Promise<void> {
  const token = `${crypto.randomUUID()}.${bytesToHex(randomBytes(32))}`;
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, user_type, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(tokenHash, userType, userId, expires.toISOString(), now.toISOString())
    .run();
  // Remove expired sessions now and then (cheap housekeeping).
  await env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now.toISOString()).run();

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: cookieSecure(c),
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function endSession(c: Context, env: Env): Promise<void> {
  const token = getCookie(c, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  deleteCookie(c, SESSION_COOKIE, { path: '/' });
}

export async function revokeUserSessions(
  env: Env,
  userType: 'farmer' | 'admin',
  userId: string,
): Promise<void> {
  await env.DB.prepare('DELETE FROM sessions WHERE user_type = ? AND user_id = ?')
    .bind(userType, userId)
    .run();
}

/** Reads the signed-in user from the HttpOnly session cookie. */
export async function readAuth(c: Context, env: Env): Promise<AuthContext | null> {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = (await env.DB.prepare(
    'SELECT user_type, user_id, expires_at FROM sessions WHERE token_hash = ?',
  )
    .bind(tokenHash)
    .first()) as { user_type: string; user_id: string; expires_at: string } | null;
  if (!row) return null;

  if (row.expires_at < new Date().toISOString()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }

  if (row.user_type === 'farmer') {
    const farmer = (await env.DB.prepare(
      'SELECT id, full_name, email, active FROM farmers WHERE id = ?',
    )
      .bind(row.user_id)
      .first()) as { id: string; full_name: string; email: string; active: number } | null;
    if (!farmer || !farmer.active) {
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
      return null;
    }
    return { role: 'farmer', userId: farmer.id, name: farmer.full_name, email: farmer.email };
  }

  const admin = (await env.DB.prepare(
    'SELECT id, name, email, active FROM admins WHERE id = ?',
  )
    .bind(row.user_id)
    .first()) as { id: string; name: string; email: string; active: number } | null;
  if (!admin || !admin.active) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return { role: 'admin', userId: admin.id, name: admin.name, email: admin.email };
}
