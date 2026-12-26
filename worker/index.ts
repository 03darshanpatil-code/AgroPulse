import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import { BUYER_CATEGORIES, UNITS } from '../src/data/constants';
import {
  daysFromNow,
  generateId,
  getKnownLocation,
  isValidEmail,
  isValidPhone,
  stripPhone,
} from '../src/utils/format';
import type { Buyer, BuyerCategory, BuyerSuggestion, Crop, CropCategory, MarketPrice, Unit } from '../src/types';
import {
  SESSION_COOKIE,
  endSession,
  hashPassword,
  readAuth,
  revokeUserSessions,
  sha256Hex,
  startSession,
  verifyPassword,
} from './auth';
import { ensureDatabase } from './db';
import type { AuthContext, Env } from './env';

type Variables = { auth: AuthContext | null; tokenHash: string | null };

const app = new Hono<{ Bindings: Env; Variables: Variables }>();

const LANGUAGES = ['en', 'kn', 'hi', 'te', 'ta', 'mr'];
const CROP_UNITS: Unit[] = UNITS;
const CROP_STATUSES = ['available', 'sold', 'unavailable'];
const MODERATION_STATUSES = ['active', 'flagged', 'removed'];
const VERIFICATION_STATUSES = ['verified', 'pending', 'unverified'];
const REQUIREMENT_STATUSES = ['active', 'expired'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

class ApiError extends Error {
  code: string;
  status: number;
  constructor(code: string, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

function fail(code: string, status = 400): never {
  throw new ApiError(code, status);
}

function asString(value: unknown, max = 500): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return Number.NaN;
}

function asBool(value: unknown): boolean {
  return value === true || value === 1 || value === 'true';
}

function isUnit(value: unknown): value is Unit {
  return typeof value === 'string' && (CROP_UNITS as string[]).includes(value);
}

function isBuyerCategory(value: unknown): value is BuyerCategory {
  return typeof value === 'string' && (BUYER_CATEGORIES as string[]).includes(value);
}

function parseStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 20);
}

function isValidImageRef(value: string): boolean {
  if (value === '') return true;
  if (value.length > 300) return false;
  return (
    /^\/api\/files\/crops\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(value) ||
    /^\/images\/[a-zA-Z0-9._-]+$/.test(value)
  );
}

function isValidDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(new Date(`${value}T00:00:00`).getTime());
}

// ---------- Row mappers (DB snake_case -> API camelCase) ----------

function toFarmer(row: Record<string, unknown>) {
  let mainCrops: string[] = [];
  try {
    mainCrops = JSON.parse(String(row.main_crops || '[]'));
  } catch {
    mainCrops = [];
  }
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    mobile: String(row.mobile),
    email: String(row.email || ''),
    village: String(row.village),
    district: String(row.district),
    state: String(row.state || 'Karnataka'),
    preferredLanguage: String(row.preferred_language || 'en'),
    farmingExperience: Number(row.farming_experience || 0),
    mainCrops,
    photoUrl: String(row.photo_url || ''),
    active: Boolean(row.active),
    createdAt: String(row.created_at),
  };
}

function toCrop(row: Record<string, unknown>): Crop {
  return {
    id: String(row.id),
    farmerId: String(row.farmer_id),
    cropName: String(row.crop_name),
    categoryId: String(row.category_id),
    image: String(row.image || ''),
    quantity: Number(row.quantity),
    unit: row.unit as Unit,
    expectedPrice: Number(row.expected_price),
    priceUnit: row.price_unit as Unit,
    harvestDate: String(row.harvest_date),
    village: String(row.village),
    district: String(row.district),
    description: String(row.description),
    status: row.status as Crop['status'],
    createdAt: String(row.created_at),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
    moderationStatus: (row.moderation_status || 'active') as Crop['moderationStatus'],
    moderationNote: row.moderation_note ? String(row.moderation_note) : undefined,
  };
}

function toBuyer(row: Record<string, unknown>): Buyer {
  let requiredCrops: string[] = [];
  try {
    requiredCrops = JSON.parse(String(row.required_crops || '[]'));
  } catch {
    requiredCrops = [];
  }
  return {
    id: String(row.id),
    businessName: String(row.business_name),
    businessCategory: String(row.business_category) as Buyer['businessCategory'],
    contactPerson: String(row.contact_person),
    phone: String(row.phone),
    whatsapp: String(row.whatsapp),
    address: String(row.address),
    village: String(row.village),
    district: String(row.district),
    state: String(row.state || 'Karnataka'),
    requiredCrops,
    quantityRequired: Number(row.quantity_required),
    quantityUnit: row.quantity_unit as Unit,
    expectedPrice: row.expected_price === null || row.expected_price === undefined ? null : Number(row.expected_price),
    priceUnit: (row.price_unit || 'quintal') as Unit,
    preferredLocation: String(row.preferred_location),
    requirementDescription: String(row.requirement_description || ''),
    description: String(row.description || ''),
    verificationStatus: String(row.verification_status) as Buyer['verificationStatus'],
    requirementStatus: String(row.requirement_status) as Buyer['requirementStatus'],
    expiryDate: String(row.expiry_date),
    latitude: row.latitude === null || row.latitude === undefined ? undefined : Number(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? undefined : Number(row.longitude),
    isSample: Boolean(row.is_sample),
    source: String(row.source || 'admin') as Buyer['source'],
    createdAt: String(row.created_at),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function toSuggestion(row: Record<string, unknown>) {
  let requiredCrops: string[] = [];
  try {
    requiredCrops = JSON.parse(String(row.required_crops || '[]'));
  } catch {
    requiredCrops = [];
  }
  return {
    id: String(row.id),
    farmerId: String(row.farmer_id),
    farmerName: String(row.farmer_name),
    businessName: String(row.business_name),
    contactPerson: String(row.contact_person),
    phone: String(row.phone),
    whatsapp: String(row.whatsapp),
    businessCategory: String(row.business_category),
    businessAddress: String(row.business_address),
    village: String(row.village),
    district: String(row.district),
    state: String(row.state || 'Karnataka'),
    requiredCrops,
    quantityRequired: Number(row.quantity_required),
    quantityUnit: row.quantity_unit as Unit,
    expectedPrice:
      row.expected_price === null || row.expected_price === undefined ? undefined : Number(row.expected_price),
    additionalInfo: String(row.additional_info || ''),
    consent: Boolean(row.consent),
    status: String(row.status) as BuyerSuggestion['status'],
    reviewerNote: String(row.reviewer_note || ''),
    createdAt: String(row.created_at),
    reviewedAt: row.reviewed_at ? String(row.reviewed_at) : undefined,
    publishedBuyerId: row.published_buyer_id ? String(row.published_buyer_id) : undefined,
  };
}

function toCategory(row: Record<string, unknown>): CropCategory & { description: string; isActive: boolean } {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description || ''),
    isActive: Boolean(row.is_active),
  };
}

function toMarketPrice(row: Record<string, unknown>): MarketPrice {
  return {
    id: String(row.id),
    cropName: String(row.crop_name),
    categoryId: String(row.category_id),
    marketName: String(row.market_name),
    location: String(row.location),
    district: String(row.district),
    minPrice: Number(row.min_price),
    maxPrice: Number(row.max_price),
    modalPrice: Number(row.modal_price),
    unit: row.unit as Unit,
    lastUpdated: String(row.last_updated),
    source: String(row.source),
    isSample: Boolean(row.is_sample),
  };
}

// ---------- Shared validation builders ----------

interface CropPayload {
  cropName: string;
  categoryId: string;
  image: string;
  quantity: number;
  unit: Unit;
  expectedPrice: number;
  priceUnit: Unit;
  harvestDate: string;
  village: string;
  district: string;
  description: string;
}

async function parseCropPayload(env: Env, body: Record<string, unknown>): Promise<CropPayload> {
  const cropName = asString(body.cropName, 60);
  const categoryId = asString(body.categoryId, 60);
  const image = asString(body.image, 300);
  const quantity = asNumber(body.quantity);
  const expectedPrice = asNumber(body.expectedPrice);
  const harvestDate = asString(body.harvestDate, 10);
  const village = asString(body.village, 80);
  const district = asString(body.district, 80);
  const description = asString(body.description, 600);

  if (
    cropName.length < 2 ||
    !categoryId ||
    !isUnit(body.unit) ||
    !isUnit(body.priceUnit) ||
    !Number.isFinite(quantity) ||
    quantity <= 0 ||
    quantity > 1_000_000 ||
    !Number.isFinite(expectedPrice) ||
    expectedPrice <= 0 ||
    expectedPrice > 10_000_000 ||
    !isValidDate(harvestDate) ||
    village.length < 2 ||
    district.length < 2 ||
    description.length < 5 ||
    !isValidImageRef(image)
  ) {
    fail('requiredFields');
  }
  const category = await env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(categoryId).first();
  if (!category) fail('requiredFields');

  return {
    cropName,
    categoryId,
    image,
    quantity,
    unit: body.unit as Unit,
    expectedPrice,
    priceUnit: body.priceUnit as Unit,
    harvestDate,
    village,
    district,
    description,
  };
}

interface BuyerPayload {
  businessName: string;
  businessCategory: BuyerCategory;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  address: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice: number | null;
  priceUnit: Unit;
  preferredLocation: string;
  requirementDescription: string;
  description: string;
  verificationStatus: string;
  requirementStatus: string;
  expiryDate: string;
  latitude: number | null;
  longitude: number | null;
}

function parseBuyerPayload(body: Record<string, unknown>): BuyerPayload {
  const businessName = asString(body.businessName, 100);
  const contactPerson = asString(body.contactPerson, 80);
  const phone = stripPhone(asString(body.phone, 20));
  const whatsapp = stripPhone(asString(body.whatsapp, 20));
  const address = asString(body.address, 300);
  const village = asString(body.village, 80);
  const district = asString(body.district, 80);
  const state = asString(body.state, 80) || 'Karnataka';
  const requiredCrops = parseStringArray(body.requiredCrops);
  const quantityRequired = asNumber(body.quantityRequired);
  const preferredLocation = asString(body.preferredLocation, 120);
  const requirementDescription = asString(body.requirementDescription, 600);
  const description = asString(body.description, 600);
  const expiryDate = asString(body.expiryDate, 10);
  const rawPrice = body.expectedPrice;
  const expectedPrice =
    rawPrice === null || rawPrice === undefined || rawPrice === '' ? null : asNumber(rawPrice);
  const rawLat = body.latitude;
  const rawLng = body.longitude;
  const latitude = rawLat === null || rawLat === undefined || rawLat === '' ? null : asNumber(rawLat);
  const longitude = rawLng === null || rawLng === undefined || rawLng === '' ? null : asNumber(rawLng);

  if (
    businessName.length < 2 ||
    !isBuyerCategory(body.businessCategory) ||
    contactPerson.length < 2 ||
    !isValidPhone(phone) ||
    !isValidPhone(whatsapp) ||
    address.length < 5 ||
    village.length < 2 ||
    district.length < 2 ||
    requiredCrops.length === 0 ||
    !Number.isFinite(quantityRequired) ||
    quantityRequired <= 0 ||
    !isUnit(body.quantityUnit) ||
    (expectedPrice !== null && (!Number.isFinite(expectedPrice) || expectedPrice <= 0)) ||
    (body.priceUnit !== undefined && body.priceUnit !== '' && !isUnit(body.priceUnit)) ||
    preferredLocation.length < 2 ||
    requirementDescription.length < 5 ||
    !isValidDate(expiryDate) ||
    (latitude !== null && (!Number.isFinite(latitude) || Math.abs(latitude) > 90)) ||
    (longitude !== null && (!Number.isFinite(longitude) || Math.abs(longitude) > 180)) ||
    typeof body.verificationStatus !== 'string' ||
    !VERIFICATION_STATUSES.includes(body.verificationStatus) ||
    typeof body.requirementStatus !== 'string' ||
    !REQUIREMENT_STATUSES.includes(body.requirementStatus)
  ) {
    fail('requiredFields');
  }

  return {
    businessName,
    businessCategory: body.businessCategory,
    contactPerson,
    phone,
    whatsapp,
    address,
    village,
    district,
    state,
    requiredCrops,
    quantityRequired,
    quantityUnit: body.quantityUnit as Unit,
    expectedPrice: expectedPrice === null ? null : expectedPrice,
    priceUnit: isUnit(body.priceUnit) ? body.priceUnit : 'quintal',
    preferredLocation,
    requirementDescription,
    description,
    verificationStatus: body.verificationStatus,
    requirementStatus: body.requirementStatus,
    expiryDate,
    latitude: latitude === null ? null : latitude,
    longitude: longitude === null ? null : longitude,
  };
}

interface SuggestionPayload {
  businessName: string;
  contactPerson: string;
  phone: string;
  whatsapp: string;
  businessCategory: BuyerCategory;
  businessAddress: string;
  village: string;
  district: string;
  state: string;
  requiredCrops: string[];
  quantityRequired: number;
  quantityUnit: Unit;
  expectedPrice: number | null;
  additionalInfo: string;
  consent: boolean;
}

function parseSuggestionPayload(body: Record<string, unknown>): SuggestionPayload {
  const businessName = asString(body.businessName, 100);
  const contactPerson = asString(body.contactPerson, 80);
  const phone = stripPhone(asString(body.phone, 20));
  const whatsapp = stripPhone(asString(body.whatsapp, 20));
  const businessAddress = asString(body.businessAddress, 300);
  const village = asString(body.village, 80);
  const district = asString(body.district, 80);
  const state = asString(body.state, 80) || 'Karnataka';
  const requiredCrops = parseStringArray(body.requiredCrops);
  const quantityRequired = asNumber(body.quantityRequired);
  const additionalInfo = asString(body.additionalInfo, 800);
  const rawPrice = body.expectedPrice;
  const expectedPrice =
    rawPrice === null || rawPrice === undefined || rawPrice === '' ? null : asNumber(rawPrice);

  if (
    businessName.length < 2 ||
    contactPerson.length < 2 ||
    !isValidPhone(phone) ||
    !isValidPhone(whatsapp) ||
    !isBuyerCategory(body.businessCategory) ||
    businessAddress.length < 5 ||
    village.length < 2 ||
    district.length < 2 ||
    requiredCrops.length === 0 ||
    !Number.isFinite(quantityRequired) ||
    quantityRequired <= 0 ||
    quantityRequired > 1_000_000 ||
    !isUnit(body.quantityUnit) ||
    (expectedPrice !== null && (!Number.isFinite(expectedPrice) || expectedPrice <= 0))
  ) {
    fail('requiredFields');
  }
  if (!asBool(body.consent)) fail('consentRequired');

  return {
    businessName,
    contactPerson,
    phone,
    whatsapp,
    businessCategory: body.businessCategory,
    businessAddress,
    village,
    district,
    state,
    requiredCrops,
    quantityRequired,
    quantityUnit: body.quantityUnit as Unit,
    expectedPrice,
    additionalInfo,
    consent: true,
  };
}

function generateTemporaryPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `Agro-${hex}`;
}

// ---------- Middleware ----------

app.use('/api/*', async (c, next) => {
  await ensureDatabase(c.env);

  // Same-origin enforcement for state-changing requests (CSRF defence in depth).
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = c.req.header('origin');
    if (origin) {
      let originHost = '';
      try {
        originHost = new URL(origin).host;
      } catch {
        originHost = '';
      }
      if (!originHost || originHost !== new URL(c.req.url).host) {
        return c.json({ error: { code: 'forbidden' } }, 403);
      }
    }
  }

  const auth = await readAuth(c, c.env);
  c.set('auth', auth);
  await next();
});

function requireAuth(c: { get: (key: 'auth') => AuthContext | null }): AuthContext {
  const auth = c.get('auth');
  if (!auth) fail('unauthorized', 401);
  return auth;
}

function requireFarmer(c: { get: (key: 'auth') => AuthContext | null }): AuthContext {
  const auth = requireAuth(c);
  if (auth.role !== 'farmer') fail('notAllowed', 403);
  return auth;
}

function requireAdmin(c: { get: (key: 'auth') => AuthContext | null }): AuthContext {
  const auth = requireAuth(c);
  if (auth.role !== 'admin') fail('notAllowed', 403);
  return auth;
}

async function readJson(c: { req: { json: () => Promise<unknown> } }): Promise<Record<string, unknown>> {
  try {
    const body = await c.req.json();
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail('requiredFields');
    return body as Record<string, unknown>;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    fail('requiredFields');
  }
}

// ---------- Health ----------

app.get('/api/health', (c) => c.json({ ok: true, service: 'agropulse', time: new Date().toISOString() }));

// ---------- Auth ----------

app.post('/api/auth/farmer/register', async (c) => {
  const body = await readJson(c);
  const fullName = asString(body.fullName, 80);
  const mobile = stripPhone(asString(body.mobile, 20));
  const email = asString(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const village = asString(body.village, 80);
  const district = asString(body.district, 80);
  const state = asString(body.state, 80) || 'Karnataka';
  const preferredLanguage = typeof body.preferredLanguage === 'string' ? body.preferredLanguage : 'en';
  const farmingExperience = Number.isFinite(asNumber(body.farmingExperience))
    ? asNumber(body.farmingExperience)
    : 0;
  const mainCrops = parseStringArray(body.mainCrops);

  if (
    fullName.length < 3 ||
    !isValidPhone(mobile) ||
    (email !== '' && !isValidEmail(email)) ||
    password.length < 6 ||
    password.length > 100 ||
    village.length < 2 ||
    district.length < 2 ||
    !LANGUAGES.includes(preferredLanguage) ||
    farmingExperience < 0 ||
    farmingExperience > 80
  ) {
    fail('requiredFields');
  }

  const existingMobile = await c.env.DB.prepare('SELECT id FROM farmers WHERE mobile = ?')
    .bind(mobile)
    .first();
  if (existingMobile) fail('mobileExists', 409);
  if (email) {
    const existingEmail = await c.env.DB.prepare('SELECT id FROM farmers WHERE lower(email) = ?')
      .bind(email)
      .first();
    if (existingEmail) fail('emailExists', 409);
  }

  const id = generateId('farmer');
  const passwordHash = await hashPassword(password);
  await c.env.DB.prepare(
    `INSERT INTO farmers
      (id, full_name, mobile, email, password_hash, village, district, state, preferred_language,
       farming_experience, main_crops, photo_url, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', 1, ?)`,
  )
    .bind(
      id,
      fullName,
      mobile,
      email,
      passwordHash,
      village,
      district,
      state,
      preferredLanguage,
      Math.round(farmingExperience),
      JSON.stringify(mainCrops),
      new Date().toISOString(),
    )
    .run();

  await startSession(c, c.env, 'farmer', id);
  const row = await c.env.DB.prepare('SELECT * FROM farmers WHERE id = ?').bind(id).first();
  return c.json({ farmer: toFarmer(row as Record<string, unknown>) }, 201);
});

app.post('/api/auth/farmer/login', async (c) => {
  const body = await readJson(c);
  const identifier = asString(body.identifier, 120);
  const password = typeof body.password === 'string' ? body.password : '';
  if (!identifier || !password) fail('requiredFields');

  const digits = stripPhone(identifier);
  const row = isValidPhone(identifier)
    ? await c.env.DB.prepare('SELECT * FROM farmers WHERE mobile = ?').bind(digits).first()
    : await c.env.DB.prepare('SELECT * FROM farmers WHERE lower(email) = ?')
        .bind(identifier.toLowerCase())
        .first();
  if (!row) fail('invalidCredentials', 401);
  const farmer = row as Record<string, unknown>;
  const valid = await verifyPassword(password, String(farmer.password_hash));
  if (!valid) fail('invalidCredentials', 401);
  if (!farmer.active) fail('accountInactive', 403);

  await startSession(c, c.env, 'farmer', String(farmer.id));
  return c.json({ farmer: toFarmer(farmer) });
});

app.post('/api/auth/admin/login', async (c) => {
  const body = await readJson(c);
  const email = asString(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  if (!email || !password) fail('requiredFields');

  const row = await c.env.DB.prepare('SELECT * FROM admins WHERE lower(email) = ?').bind(email).first();
  if (!row) fail('invalidCredentials', 401);
  const admin = row as Record<string, unknown>;
  const valid = await verifyPassword(password, String(admin.password_hash));
  if (!valid) fail('invalidCredentials', 401);
  if (!admin.active) fail('accountInactive', 403);

  await startSession(c, c.env, 'admin', String(admin.id));
  return c.json({
    session: {
      role: 'admin',
      userId: String(admin.id),
      name: String(admin.name),
      email: String(admin.email),
    },
  });
});

app.post('/api/auth/logout', async (c) => {
  await endSession(c, c.env);
  return c.json({ ok: true });
});

app.get('/api/auth/session', (c) => {
  const auth = c.get('auth');
  if (!auth) return c.json({ session: null });
  return c.json({
    session: { role: auth.role, userId: auth.userId, name: auth.name, email: auth.email },
  });
});

app.post('/api/auth/forgot-password', async (c) => {
  const body = await readJson(c);
  const identifier = asString(body.identifier, 120);
  if (!identifier) fail('requiredFields');

  const row = isValidPhone(identifier)
    ? await c.env.DB.prepare('SELECT id FROM farmers WHERE mobile = ?').bind(stripPhone(identifier)).first()
    : await c.env.DB.prepare('SELECT id FROM farmers WHERE lower(email) = ?')
        .bind(identifier.toLowerCase())
        .first();

  // Always answer the same way so accounts cannot be enumerated.
  if (row) {
    const farmerId = String((row as Record<string, unknown>).id);
    const pending = await c.env.DB.prepare(
      "SELECT id FROM password_reset_requests WHERE farmer_id = ? AND status = 'pending'",
    )
      .bind(farmerId)
      .first();
    if (!pending) {
      await c.env.DB.prepare(
        "INSERT INTO password_reset_requests (id, farmer_id, status, created_at) VALUES (?, ?, 'pending', ?)",
      )
        .bind(generateId('reset'), farmerId, new Date().toISOString())
        .run();
    }
  }
  return c.json({ ok: true });
});

app.post('/api/auth/change-password', async (c) => {
  const auth = requireAuth(c);
  const body = await readJson(c);
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  if (!currentPassword || newPassword.length < 6 || newPassword.length > 100) fail('requiredFields');

  const table = auth.role === 'farmer' ? 'farmers' : 'admins';
  const row = await c.env.DB.prepare(`SELECT password_hash FROM ${table} WHERE id = ?`)
    .bind(auth.userId)
    .first();
  if (!row) fail('notFound', 404);
  const valid = await verifyPassword(currentPassword, String((row as Record<string, unknown>).password_hash));
  if (!valid) fail('invalidCurrentPassword', 400);

  const passwordHash = await hashPassword(newPassword);
  await c.env.DB.prepare(`UPDATE ${table} SET password_hash = ? WHERE id = ?`)
    .bind(passwordHash, auth.userId)
    .run();
  // Sign out every other session; keep only the session that made this change.
  const token = getCookie(c, SESSION_COOKIE);
  const currentHash = token ? await sha256Hex(token) : '';
  await c.env.DB.prepare(
    'DELETE FROM sessions WHERE user_type = ? AND user_id = ? AND token_hash <> ?',
  )
    .bind(auth.role, auth.userId, currentHash)
    .run();
  return c.json({ ok: true });
});

// ---------- Farmer profile ----------

app.put('/api/farmers/me', async (c) => {
  const auth = requireFarmer(c);
  const body = await readJson(c);
  const fullName = asString(body.fullName, 80);
  const mobile = stripPhone(asString(body.mobile, 20));
  const email = asString(body.email, 120).toLowerCase();
  const village = asString(body.village, 80);
  const district = asString(body.district, 80);
  const state = asString(body.state, 80) || 'Karnataka';
  const preferredLanguage = typeof body.preferredLanguage === 'string' ? body.preferredLanguage : 'en';
  const farmingExperience = asNumber(body.farmingExperience);
  const mainCrops = parseStringArray(body.mainCrops);
  const photoUrl = asString(body.photoUrl, 300);

  if (
    fullName.length < 3 ||
    !isValidPhone(mobile) ||
    (email !== '' && !isValidEmail(email)) ||
    village.length < 2 ||
    district.length < 2 ||
    !LANGUAGES.includes(preferredLanguage) ||
    !Number.isFinite(farmingExperience) ||
    farmingExperience < 0 ||
    farmingExperience > 80 ||
    (photoUrl !== '' && !isValidImageRef(photoUrl))
  ) {
    fail('requiredFields');
  }

  const mobileClash = await c.env.DB.prepare('SELECT id FROM farmers WHERE mobile = ? AND id <> ?')
    .bind(mobile, auth.userId)
    .first();
  if (mobileClash) fail('mobileExists', 409);
  if (email) {
    const emailClash = await c.env.DB.prepare(
      'SELECT id FROM farmers WHERE lower(email) = ? AND id <> ?',
    )
      .bind(email, auth.userId)
      .first();
    if (emailClash) fail('emailExists', 409);
  }

  await c.env.DB.prepare(
    `UPDATE farmers SET full_name = ?, mobile = ?, email = ?, village = ?, district = ?, state = ?,
      preferred_language = ?, farming_experience = ?, main_crops = ?, photo_url = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      fullName,
      mobile,
      email,
      village,
      district,
      state,
      preferredLanguage,
      Math.round(farmingExperience),
      JSON.stringify(mainCrops),
      photoUrl,
      new Date().toISOString(),
      auth.userId,
    )
    .run();

  const row = await c.env.DB.prepare('SELECT * FROM farmers WHERE id = ?').bind(auth.userId).first();
  return c.json({ farmer: toFarmer(row as Record<string, unknown>) });
});

// ---------- Categories ----------

app.get('/api/categories', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM categories ORDER BY created_at ASC, name ASC').all();
  return c.json({ categories: (results || []).map((row) => toCategory(row as Record<string, unknown>)) });
});

app.post('/api/categories', async (c) => {
  requireAdmin(c);
  const body = await readJson(c);
  const name = asString(body.name, 60);
  const description = asString(body.description, 300);
  if (name.length < 2) fail('requiredFields');
  const clash = await c.env.DB.prepare('SELECT id FROM categories WHERE lower(name) = lower(?)')
    .bind(name)
    .first();
  if (clash) fail('duplicateCategory', 409);
  const id = generateId('cat');
  await c.env.DB.prepare(
    'INSERT INTO categories (id, name, description, is_active, created_at) VALUES (?, ?, ?, 1, ?)',
  )
    .bind(id, name, description, new Date().toISOString())
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  return c.json({ category: toCategory(row as Record<string, unknown>) }, 201);
});

app.put('/api/categories/:id', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const name = asString(body.name, 60);
  const description = asString(body.description, 300);
  if (name.length < 2) fail('requiredFields');
  const existing = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);
  const clash = await c.env.DB.prepare(
    'SELECT id FROM categories WHERE lower(name) = lower(?) AND id <> ?',
  )
    .bind(name, id)
    .first();
  if (clash) fail('duplicateCategory', 409);
  const nextDescription =
    body.description === undefined ? String((existing as Record<string, unknown>).description || '') : description;
  await c.env.DB.prepare('UPDATE categories SET name = ?, description = ? WHERE id = ?')
    .bind(name, nextDescription, id)
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM categories WHERE id = ?').bind(id).first();
  return c.json({ category: toCategory(row as Record<string, unknown>) });
});

app.delete('/api/categories/:id', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT id FROM categories WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);

  // Reassign crops to the fallback "Other" category so no crop loses its category.
  let fallback = await c.env.DB.prepare("SELECT id FROM categories WHERE lower(name) = 'other'").first();
  if (!fallback) {
    const fallbackId = generateId('cat');
    await c.env.DB.prepare(
      "INSERT INTO categories (id, name, description, is_active, created_at) VALUES (?, 'Other', '', 1, ?)",
    )
      .bind(fallbackId, new Date().toISOString())
      .run();
    fallback = { id: fallbackId } as Record<string, unknown>;
  }
  const fallbackId = String((fallback as Record<string, unknown>).id);
  if (fallbackId === id) fail('notAllowed', 400);

  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE crops SET category_id = ? WHERE category_id = ?').bind(fallbackId, id),
    c.env.DB.prepare('DELETE FROM categories WHERE id = ?').bind(id),
  ]);
  return c.json({ ok: true });
});

// ---------- Crops ----------

app.get('/api/crops', async (c) => {
  const auth = requireAuth(c);
  let results: unknown[];
  if (auth.role === 'admin') {
    const response = await c.env.DB.prepare('SELECT * FROM crops ORDER BY created_at DESC').all();
    results = response.results || [];
  } else {
    const response = await c.env.DB.prepare('SELECT * FROM crops WHERE farmer_id = ? ORDER BY created_at DESC')
      .bind(auth.userId)
      .all();
    results = response.results || [];
  }
  return c.json({ crops: results.map((row) => toCrop(row as Record<string, unknown>)) });
});

app.get('/api/crops/:id', async (c) => {
  const auth = requireAuth(c);
  const id = c.req.param('id');
  const row = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  const crop = row as Record<string, unknown>;
  if (auth.role !== 'admin' && String(crop.farmer_id) !== auth.userId) fail('notFound', 404);
  return c.json({ crop: toCrop(crop) });
});

app.post('/api/crops', async (c) => {
  const auth = requireFarmer(c);
  const body = await readJson(c);
  const payload = await parseCropPayload(c.env, body);
  const id = generateId('crop');
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO crops
      (id, farmer_id, crop_name, category_id, image, quantity, unit, expected_price, price_unit,
       harvest_date, village, district, description, status, moderation_status, moderation_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', 'active', '', ?)`,
  )
    .bind(
      id,
      auth.userId,
      payload.cropName,
      payload.categoryId,
      payload.image,
      payload.quantity,
      payload.unit,
      payload.expectedPrice,
      payload.priceUnit,
      payload.harvestDate,
      payload.village,
      payload.district,
      payload.description,
      now,
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  return c.json({ crop: toCrop(row as Record<string, unknown>) }, 201);
});

app.put('/api/crops/:id', async (c) => {
  const auth = requireFarmer(c);
  const id = c.req.param('id');
  const row = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  const existing = row as Record<string, unknown>;
  if (String(existing.farmer_id) !== auth.userId) fail('notFound', 404);
  if (String(existing.moderation_status) === 'removed') fail('notAllowed', 403);

  const body = await readJson(c);
  const payload = await parseCropPayload(c.env, body);
  await c.env.DB.prepare(
    `UPDATE crops SET crop_name = ?, category_id = ?, image = ?, quantity = ?, unit = ?, expected_price = ?,
      price_unit = ?, harvest_date = ?, village = ?, district = ?, description = ?, updated_at = ?
     WHERE id = ? AND farmer_id = ?`,
  )
    .bind(
      payload.cropName,
      payload.categoryId,
      payload.image,
      payload.quantity,
      payload.unit,
      payload.expectedPrice,
      payload.priceUnit,
      payload.harvestDate,
      payload.village,
      payload.district,
      payload.description,
      new Date().toISOString(),
      id,
      auth.userId,
    )
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  return c.json({ crop: toCrop(updated as Record<string, unknown>) });
});

app.patch('/api/crops/:id/status', async (c) => {
  const auth = requireFarmer(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const status = asString(body.status, 20);
  if (!CROP_STATUSES.includes(status)) fail('invalidStatus');
  const row = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  const existing = row as Record<string, unknown>;
  if (String(existing.farmer_id) !== auth.userId) fail('notFound', 404);
  if (String(existing.moderation_status) === 'removed') fail('notAllowed', 403);
  await c.env.DB.prepare('UPDATE crops SET status = ?, updated_at = ? WHERE id = ? AND farmer_id = ?')
    .bind(status, new Date().toISOString(), id, auth.userId)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  return c.json({ crop: toCrop(updated as Record<string, unknown>) });
});

app.delete('/api/crops/:id', async (c) => {
  const auth = requireFarmer(c);
  const id = c.req.param('id');
  const row = await c.env.DB.prepare('SELECT farmer_id FROM crops WHERE id = ?').bind(id).first();
  if (!row || String((row as Record<string, unknown>).farmer_id) !== auth.userId) fail('notFound', 404);
  await c.env.DB.prepare('DELETE FROM crops WHERE id = ? AND farmer_id = ?').bind(id, auth.userId).run();
  return c.json({ ok: true });
});

app.patch('/api/admin/crops/:id/moderation', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const status = asString(body.moderationStatus, 20);
  const note = asString(body.note, 300);
  if (!MODERATION_STATUSES.includes(status)) fail('invalidStatus');
  const row = await c.env.DB.prepare('SELECT id FROM crops WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  await c.env.DB.prepare(
    'UPDATE crops SET moderation_status = ?, moderation_note = ?, updated_at = ? WHERE id = ?',
  )
    .bind(status, status === 'active' ? '' : note, new Date().toISOString(), id)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM crops WHERE id = ?').bind(id).first();
  return c.json({ crop: toCrop(updated as Record<string, unknown>) });
});

// ---------- Buyers ----------

app.get('/api/buyers', async (c) => {
  requireAuth(c);
  const { results } = await c.env.DB.prepare('SELECT * FROM buyers ORDER BY created_at DESC').all();
  return c.json({ buyers: (results || []).map((row) => toBuyer(row as Record<string, unknown>)) });
});

app.get('/api/buyers/:id', async (c) => {
  requireAuth(c);
  const row = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(c.req.param('id')).first();
  if (!row) fail('notFound', 404);
  return c.json({ buyer: toBuyer(row as Record<string, unknown>) });
});

app.post('/api/buyers', async (c) => {
  requireAdmin(c);
  const body = await readJson(c);
  const payload = parseBuyerPayload(body);
  const isSample = asBool(body.isSample);
  const id = generateId('buyer');
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO buyers
      (id, business_name, business_category, contact_person, phone, whatsapp, address, village, district, state,
       required_crops, quantity_required, quantity_unit, expected_price, price_unit, preferred_location,
       requirement_description, description, verification_status, requirement_status, expiry_date,
       latitude, longitude, is_sample, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      payload.businessName,
      payload.businessCategory,
      payload.contactPerson,
      payload.phone,
      payload.whatsapp,
      payload.address,
      payload.village,
      payload.district,
      payload.state,
      JSON.stringify(payload.requiredCrops),
      payload.quantityRequired,
      payload.quantityUnit,
      payload.expectedPrice,
      payload.priceUnit,
      payload.preferredLocation,
      payload.requirementDescription,
      payload.description,
      payload.verificationStatus,
      payload.requirementStatus,
      payload.expiryDate,
      payload.latitude,
      payload.longitude,
      isSample ? 1 : 0,
      isSample ? 'sample' : 'admin',
      now,
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first();
  return c.json({ buyer: toBuyer(row as Record<string, unknown>) }, 201);
});

app.put('/api/buyers/:id', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const existingRow = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first();
  if (!existingRow) fail('notFound', 404);
  const existing = existingRow as Record<string, unknown>;
  const body = await readJson(c);
  const payload = parseBuyerPayload(body);
  const isSample = body.isSample === undefined ? Boolean(existing.is_sample) : asBool(body.isSample);
  const source = String(existing.source || 'admin');
  await c.env.DB.prepare(
    `UPDATE buyers SET business_name = ?, business_category = ?, contact_person = ?, phone = ?, whatsapp = ?,
      address = ?, village = ?, district = ?, state = ?, required_crops = ?, quantity_required = ?,
      quantity_unit = ?, expected_price = ?, price_unit = ?, preferred_location = ?,
      requirement_description = ?, description = ?, verification_status = ?, requirement_status = ?,
      expiry_date = ?, latitude = ?, longitude = ?, is_sample = ?, updated_at = ?
     WHERE id = ?`,
  )
    .bind(
      payload.businessName,
      payload.businessCategory,
      payload.contactPerson,
      payload.phone,
      payload.whatsapp,
      payload.address,
      payload.village,
      payload.district,
      payload.state,
      JSON.stringify(payload.requiredCrops),
      payload.quantityRequired,
      payload.quantityUnit,
      payload.expectedPrice,
      payload.priceUnit,
      payload.preferredLocation,
      payload.requirementDescription,
      payload.description,
      payload.verificationStatus,
      payload.requirementStatus,
      payload.expiryDate,
      payload.latitude,
      payload.longitude,
      isSample ? 1 : 0,
      new Date().toISOString(),
      id,
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first();
  return c.json({ buyer: toBuyer(row as Record<string, unknown>) });
});

app.delete('/api/buyers/:id', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const existing = await c.env.DB.prepare('SELECT id FROM buyers WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);
  await c.env.DB.prepare('DELETE FROM buyers WHERE id = ?').bind(id).run();
  return c.json({ ok: true });
});

app.patch('/api/buyers/:id/verification', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const status = asString(body.status, 20);
  if (!VERIFICATION_STATUSES.includes(status)) fail('invalidStatus');
  const existing = await c.env.DB.prepare('SELECT id FROM buyers WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);
  await c.env.DB.prepare('UPDATE buyers SET verification_status = ?, updated_at = ? WHERE id = ?')
    .bind(status, new Date().toISOString(), id)
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first();
  return c.json({ buyer: toBuyer(row as Record<string, unknown>) });
});

app.patch('/api/buyers/:id/requirement', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const status = asString(body.status, 20);
  if (!REQUIREMENT_STATUSES.includes(status)) fail('invalidStatus');
  const existing = await c.env.DB.prepare('SELECT id FROM buyers WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);
  await c.env.DB.prepare('UPDATE buyers SET requirement_status = ?, updated_at = ? WHERE id = ?')
    .bind(status, new Date().toISOString(), id)
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(id).first();
  return c.json({ buyer: toBuyer(row as Record<string, unknown>) });
});

// ---------- Buyer suggestions ----------

app.get('/api/suggestions', async (c) => {
  const auth = requireAuth(c);
  let results: unknown[];
  if (auth.role === 'admin') {
    const response = await c.env.DB.prepare('SELECT * FROM buyer_suggestions ORDER BY created_at DESC').all();
    results = response.results || [];
  } else {
    const response = await c.env.DB.prepare(
      'SELECT * FROM buyer_suggestions WHERE farmer_id = ? ORDER BY created_at DESC',
    )
      .bind(auth.userId)
      .all();
    results = response.results || [];
  }
  return c.json({ suggestions: results.map((row) => toSuggestion(row as Record<string, unknown>)) });
});

app.post('/api/suggestions', async (c) => {
  const auth = requireFarmer(c);
  const body = await readJson(c);
  const payload = parseSuggestionPayload(body);

  const duplicate = await c.env.DB.prepare(
    `SELECT id FROM buyer_suggestions
     WHERE lower(business_name) = lower(?) AND phone = ? AND status IN ('pending', 'approved')`,
  )
    .bind(payload.businessName, payload.phone)
    .first();
  if (duplicate) fail('duplicateSuggestion', 409);
  const existingBuyer = await c.env.DB.prepare(
    'SELECT id FROM buyers WHERE lower(business_name) = lower(?) AND phone = ?',
  )
    .bind(payload.businessName, payload.phone)
    .first();
  if (existingBuyer) fail('duplicateSuggestion', 409);

  const id = generateId('sug');
  await c.env.DB.prepare(
    `INSERT INTO buyer_suggestions
      (id, farmer_id, farmer_name, business_name, contact_person, phone, whatsapp, business_category,
       business_address, village, district, state, required_crops, quantity_required, quantity_unit,
       expected_price, additional_info, consent, status, reviewer_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending', '', ?)`,
  )
    .bind(
      id,
      auth.userId,
      auth.name,
      payload.businessName,
      payload.contactPerson,
      payload.phone,
      payload.whatsapp,
      payload.businessCategory,
      payload.businessAddress,
      payload.village,
      payload.district,
      payload.state,
      JSON.stringify(payload.requiredCrops),
      payload.quantityRequired,
      payload.quantityUnit,
      payload.expectedPrice,
      payload.additionalInfo,
      new Date().toISOString(),
    )
    .run();
  const row = await c.env.DB.prepare('SELECT * FROM buyer_suggestions WHERE id = ?').bind(id).first();
  return c.json({ suggestion: toSuggestion(row as Record<string, unknown>) }, 201);
});

app.post('/api/admin/suggestions/:id/approve', async (c) => {
  const admin = requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const note = asString(body.note, 400);
  const row = await c.env.DB.prepare('SELECT * FROM buyer_suggestions WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  const suggestion = row as Record<string, unknown>;
  if (String(suggestion.status) !== 'pending') fail('invalidStatus');
  if (!suggestion.consent) fail('consentRequired');

  const now = new Date().toISOString();
  const phone = String(suggestion.phone);

  // Avoid duplicate buyer records: link to an existing buyer when one already matches.
  const duplicate = await c.env.DB.prepare(
    'SELECT id FROM buyers WHERE lower(business_name) = lower(?) AND phone = ?',
  )
    .bind(String(suggestion.business_name), phone)
    .first();

  let buyerId: string;
  if (duplicate) {
    buyerId = String((duplicate as Record<string, unknown>).id);
    await c.env.DB.prepare(
      `UPDATE buyer_suggestions SET status = 'approved', reviewer_note = ?, reviewed_by = ?, reviewed_at = ?,
        published_buyer_id = ? WHERE id = ? AND status = 'pending'`,
    )
      .bind(note, admin.userId, now, buyerId, id)
      .run();
  } else {
    buyerId = generateId('buyer');
    const location = getKnownLocation(String(suggestion.village));
    let requiredCrops: string[] = [];
    try {
      requiredCrops = JSON.parse(String(suggestion.required_crops || '[]'));
    } catch {
      requiredCrops = [];
    }
    const rawPrice = suggestion.expected_price;
    const expectedPrice = rawPrice === null || rawPrice === undefined ? null : Number(rawPrice);

    const statements = [
      c.env.DB.prepare(
        `INSERT INTO buyers
          (id, business_name, business_category, contact_person, phone, whatsapp, address, village, district, state,
           required_crops, quantity_required, quantity_unit, expected_price, price_unit, preferred_location,
           requirement_description, description, verification_status, requirement_status, expiry_date,
           latitude, longitude, is_sample, source, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'quintal', ?, ?, ?, 'verified', 'active', ?, ?, ?, 0, 'suggestion', ?)`,
      ).bind(
        buyerId,
        String(suggestion.business_name),
        String(suggestion.business_category),
        String(suggestion.contact_person),
        phone,
        String(suggestion.whatsapp),
        String(suggestion.business_address),
        String(suggestion.village),
        String(suggestion.district),
        String(suggestion.state || 'Karnataka'),
        JSON.stringify(requiredCrops),
        Number(suggestion.quantity_required),
        String(suggestion.quantity_unit),
        expectedPrice,
        String(suggestion.village),
        String(suggestion.additional_info || '') || 'Buyer requirement shared by a farmer.',
        String(suggestion.additional_info || '') || 'Buyer suggestion approved by AgroPulse admin.',
        daysFromNow(60),
        location?.latitude ?? null,
        location?.longitude ?? null,
        now,
      ),
      c.env.DB.prepare(
        `UPDATE buyer_suggestions SET status = 'approved', reviewer_note = ?, reviewed_by = ?, reviewed_at = ?,
          published_buyer_id = ? WHERE id = ? AND status = 'pending'`,
      ).bind(note, admin.userId, now, buyerId, id),
    ];
    await c.env.DB.batch(statements);
  }

  const updatedSuggestion = await c.env.DB.prepare('SELECT * FROM buyer_suggestions WHERE id = ?')
    .bind(id)
    .first();
  const buyerRow = await c.env.DB.prepare('SELECT * FROM buyers WHERE id = ?').bind(buyerId).first();
  return c.json({
    suggestion: toSuggestion(updatedSuggestion as Record<string, unknown>),
    buyer: buyerRow ? toBuyer(buyerRow as Record<string, unknown>) : null,
  });
});

app.post('/api/admin/suggestions/:id/reject', async (c) => {
  const admin = requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const note = asString(body.note, 400);
  if (note.length < 2) fail('noteRequired');
  const row = await c.env.DB.prepare('SELECT * FROM buyer_suggestions WHERE id = ?').bind(id).first();
  if (!row) fail('notFound', 404);
  if (String((row as Record<string, unknown>).status) !== 'pending') fail('invalidStatus');
  await c.env.DB.prepare(
    `UPDATE buyer_suggestions SET status = 'rejected', reviewer_note = ?, reviewed_by = ?, reviewed_at = ?
     WHERE id = ? AND status = 'pending'`,
  )
    .bind(note, admin.userId, new Date().toISOString(), id)
    .run();
  const updated = await c.env.DB.prepare('SELECT * FROM buyer_suggestions WHERE id = ?').bind(id).first();
  return c.json({ suggestion: toSuggestion(updated as Record<string, unknown>) });
});

// ---------- Admin: farmers & password resets ----------

app.get('/api/admin/farmers', async (c) => {
  requireAdmin(c);
  const { results } = await c.env.DB.prepare('SELECT * FROM farmers ORDER BY created_at DESC').all();
  return c.json({ farmers: (results || []).map((row) => toFarmer(row as Record<string, unknown>)) });
});

app.patch('/api/admin/farmers/:id/active', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const body = await readJson(c);
  const active = asBool(body.active);
  const existing = await c.env.DB.prepare('SELECT id FROM farmers WHERE id = ?').bind(id).first();
  if (!existing) fail('notFound', 404);
  await c.env.DB.prepare('UPDATE farmers SET active = ?, updated_at = ? WHERE id = ?')
    .bind(active ? 1 : 0, new Date().toISOString(), id)
    .run();
  if (!active) await revokeUserSessions(c.env, 'farmer', id);
  const row = await c.env.DB.prepare('SELECT * FROM farmers WHERE id = ?').bind(id).first();
  return c.json({ farmer: toFarmer(row as Record<string, unknown>) });
});

app.get('/api/admin/password-requests', async (c) => {
  requireAdmin(c);
  const { results } = await c.env.DB.prepare(
    `SELECT r.id, r.farmer_id, r.status, r.created_at, r.completed_at, f.full_name, f.mobile, f.email
     FROM password_reset_requests r JOIN farmers f ON f.id = r.farmer_id
     ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC`,
  ).all();
  return c.json({
    requests: (results || []).map((row) => {
      const r = row as Record<string, unknown>;
      return {
        id: String(r.id),
        farmerId: String(r.farmer_id),
        farmerName: String(r.full_name),
        farmerMobile: String(r.mobile),
        farmerEmail: String(r.email || ''),
        status: String(r.status),
        createdAt: String(r.created_at),
        completedAt: r.completed_at ? String(r.completed_at) : undefined,
      };
    }),
  });
});

app.post('/api/admin/password-requests/:id/reset', async (c) => {
  requireAdmin(c);
  const id = c.req.param('id');
  const request = await c.env.DB.prepare('SELECT * FROM password_reset_requests WHERE id = ?').bind(id).first();
  if (!request) fail('notFound', 404);
  const reqRow = request as Record<string, unknown>;
  if (String(reqRow.status) !== 'pending') fail('invalidStatus');
  const farmer = await c.env.DB.prepare('SELECT id, full_name, mobile FROM farmers WHERE id = ?')
    .bind(String(reqRow.farmer_id))
    .first();
  if (!farmer) fail('notFound', 404);

  const temporaryPassword = generateTemporaryPassword();
  const passwordHash = await hashPassword(temporaryPassword);
  const now = new Date().toISOString();
  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE farmers SET password_hash = ?, updated_at = ? WHERE id = ?').bind(
      passwordHash,
      now,
      String(reqRow.farmer_id),
    ),
    c.env.DB.prepare(
      "UPDATE password_reset_requests SET status = 'completed', completed_at = ? WHERE id = ? AND status = 'pending'",
    ).bind(now, id),
  ]);
  await revokeUserSessions(c.env, 'farmer', String(reqRow.farmer_id));

  return c.json({
    temporaryPassword,
    farmerName: String((farmer as Record<string, unknown>).full_name),
    farmerMobile: String((farmer as Record<string, unknown>).mobile),
  });
});

// ---------- Market prices ----------

app.get('/api/market-prices', async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM market_prices ORDER BY crop_name ASC, market_name ASC').all();
  return c.json({ prices: (results || []).map((row) => toMarketPrice(row as Record<string, unknown>)) });
});

// ---------- Uploads (Cloudflare R2) ----------

app.post('/api/uploads', async (c) => {
  requireAuth(c);
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    fail('uploadFailed', 400);
  }
  const entry = form.get('file');
  if (!entry || typeof entry === 'string') fail('imageInvalid', 400);
  const file = entry as File;
  const contentType = file.type || '';
  const ext = IMAGE_TYPES[contentType];
  if (!ext) fail('imageInvalid', 400);
  if (file.size <= 0) fail('imageInvalid', 400);
  if (file.size > MAX_IMAGE_BYTES) fail('imageTooLarge', 413);

  const buffer = await file.arrayBuffer();
  // Verify the file actually starts with the expected image signature.
  const head = new Uint8Array(buffer.slice(0, 12));
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng =
    head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47 && head[4] === 0x0d && head[5] === 0x0a;
  const isWebp =
    head[0] === 0x52 && head[1] === 0x49 && head[2] === 0x46 && head[3] === 0x46 && head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
  if (
    (ext === 'jpg' && !isJpeg) ||
    (ext === 'png' && !isPng) ||
    (ext === 'webp' && !isWebp)
  ) {
    fail('imageInvalid', 400);
  }

  const key = `crops/${crypto.randomUUID()}.${ext}`;
  await c.env.FILES.put(key, buffer, { httpMetadata: { contentType } });
  return c.json({ url: `/api/files/${key}`, key, size: file.size, contentType }, 201);
});

app.get('/api/files/*', async (c) => {
  const key = decodeURIComponent(c.req.path.replace('/api/files/', ''));
  if (!/^crops\/[a-f0-9-]{36}\.(jpg|png|webp)$/.test(key)) {
    return c.json({ error: { code: 'notFound' } }, 404);
  }
  const object = await c.env.FILES.get(key);
  if (!object) return c.json({ error: { code: 'notFound' } }, 404);
  const headers = new Headers();
  headers.set('Content-Type', object.httpMetadata?.contentType || 'application/octet-stream');
  headers.set('Content-Length', String(object.size));
  headers.set('Cache-Control', 'public, max-age=31536000, immutable');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  return new Response(object.body, { status: 200, headers });
});

// ---------- JSON 404 for unknown API routes, then static assets ----------

app.all('/api/*', (c) => c.json({ error: { code: 'notFound' } }, 404));

app.all('*', (c) => {
  if (c.env.ASSETS) return c.env.ASSETS.fetch(c.req.raw);
  return c.text('Not found', 404);
});

app.onError((error, c) => {
  if (error instanceof ApiError) {
    return c.json({ error: { code: error.code } }, error.status as 400);
  }
  console.error('Unhandled API error:', error);
  return c.json({ error: { code: 'serverError' } }, 500);
});

export default app;
