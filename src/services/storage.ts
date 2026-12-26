import { STORAGE_PREFIX } from '../data/constants';

export class ServiceError extends Error {
  code: string;

  constructor(code: string) {
    super(code);
    this.name = 'ServiceError';
    this.code = code;
  }
}

/**
 * Small helpers for harmless local UI preferences (language, form drafts).
 * Application records are never stored in localStorage; they live in the
 * Worker's D1 database behind /api.
 */
export function readValue<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeValue<T>(key: string, value: T): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
}

export function removeValue(key: string): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  window.localStorage.removeItem(STORAGE_PREFIX + key);
}
