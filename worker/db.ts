import {
  seedBuyers,
  seedCategories,
  seedCrops,
  seedFarmers,
  seedMarketPrices,
  seedSuggestions,
} from '../src/data/mockData';
import { hashPassword } from './auth';
import type { Env } from './env';

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS farmers (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    email TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    village TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'Karnataka',
    preferred_language TEXT NOT NULL DEFAULT 'en',
    farming_experience INTEGER NOT NULL DEFAULT 0,
    main_crops TEXT NOT NULL DEFAULT '[]',
    photo_url TEXT NOT NULL DEFAULT '',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL,
    updated_at TEXT
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_farmers_mobile ON farmers(mobile)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_farmers_email ON farmers(lower(email)) WHERE email <> ''`,
  `CREATE TABLE IF NOT EXISTS admins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_email ON admins(lower(email))`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_type TEXT NOT NULL CHECK (user_type IN ('farmer', 'admin')),
    user_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_type, user_id)`,
  `CREATE TABLE IF NOT EXISTS password_reset_requests (
    id TEXT PRIMARY KEY,
    farmer_id TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    created_at TEXT NOT NULL,
    completed_at TEXT,
    completed_by TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_name ON categories(lower(name))`,
  `CREATE TABLE IF NOT EXISTS crops (
    id TEXT PRIMARY KEY,
    farmer_id TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
    crop_name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES categories(id),
    image TEXT NOT NULL DEFAULT '',
    quantity REAL NOT NULL CHECK (quantity > 0),
    unit TEXT NOT NULL CHECK (unit IN ('kg', 'quintal', 'tonne')),
    expected_price REAL NOT NULL CHECK (expected_price > 0),
    price_unit TEXT NOT NULL CHECK (price_unit IN ('kg', 'quintal', 'tonne')),
    harvest_date TEXT NOT NULL,
    village TEXT NOT NULL,
    district TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'sold', 'unavailable')),
    moderation_status TEXT NOT NULL DEFAULT 'active' CHECK (moderation_status IN ('active', 'flagged', 'removed')),
    moderation_note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_crops_farmer ON crops(farmer_id)`,
  `CREATE TABLE IF NOT EXISTS buyers (
    id TEXT PRIMARY KEY,
    business_name TEXT NOT NULL,
    business_category TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    address TEXT NOT NULL,
    village TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'Karnataka',
    required_crops TEXT NOT NULL DEFAULT '[]',
    quantity_required REAL NOT NULL CHECK (quantity_required > 0),
    quantity_unit TEXT NOT NULL CHECK (quantity_unit IN ('kg', 'quintal', 'tonne')),
    expected_price REAL CHECK (expected_price IS NULL OR expected_price > 0),
    price_unit TEXT NOT NULL DEFAULT 'quintal' CHECK (price_unit IN ('kg', 'quintal', 'tonne')),
    preferred_location TEXT NOT NULL,
    requirement_description TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    verification_status TEXT NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('verified', 'pending', 'unverified')),
    requirement_status TEXT NOT NULL DEFAULT 'active' CHECK (requirement_status IN ('active', 'expired')),
    expiry_date TEXT NOT NULL,
    latitude REAL,
    longitude REAL,
    is_sample INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('sample', 'admin', 'suggestion')),
    created_at TEXT NOT NULL,
    updated_at TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_buyers_name ON buyers(lower(business_name))`,
  `CREATE TABLE IF NOT EXISTS buyer_suggestions (
    id TEXT PRIMARY KEY,
    farmer_id TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
    farmer_name TEXT NOT NULL,
    business_name TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    phone TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    business_category TEXT NOT NULL,
    business_address TEXT NOT NULL,
    village TEXT NOT NULL,
    district TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'Karnataka',
    required_crops TEXT NOT NULL,
    quantity_required REAL NOT NULL CHECK (quantity_required > 0),
    quantity_unit TEXT NOT NULL CHECK (quantity_unit IN ('kg', 'quintal', 'tonne')),
    expected_price REAL CHECK (expected_price IS NULL OR expected_price > 0),
    additional_info TEXT NOT NULL DEFAULT '',
    consent INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewer_note TEXT NOT NULL DEFAULT '',
    reviewed_by TEXT,
    reviewed_at TEXT,
    published_buyer_id TEXT REFERENCES buyers(id) ON DELETE SET NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_suggestions_farmer ON buyer_suggestions(farmer_id)`,
  `CREATE TABLE IF NOT EXISTS market_prices (
    id TEXT PRIMARY KEY,
    crop_name TEXT NOT NULL,
    category_id TEXT NOT NULL,
    market_name TEXT NOT NULL,
    location TEXT NOT NULL,
    district TEXT NOT NULL,
    min_price REAL NOT NULL,
    max_price REAL NOT NULL,
    modal_price REAL NOT NULL,
    unit TEXT NOT NULL,
    last_updated TEXT NOT NULL,
    source TEXT NOT NULL,
    is_sample INTEGER NOT NULL DEFAULT 1
  )`,
];

async function batchChunks(env: Env, statements: D1PreparedStatement[], size = 40): Promise<void> {
  for (let i = 0; i < statements.length; i += size) {
    await env.DB.batch(statements.slice(i, i + size));
  }
}

async function seedDatabase(env: Env): Promise<void> {
  const now = new Date().toISOString();
  const statements: D1PreparedStatement[] = [];

  seedCategories.forEach((category, index) => {
    statements.push(
      env.DB.prepare(
        'INSERT OR IGNORE INTO categories (id, name, description, is_active, created_at) VALUES (?, ?, ?, ?, ?)',
      ).bind(category.id, category.name, '', 1, `2026-11-01T08:00:${String(index).padStart(2, '0')}.000Z`),
    );
  });

  for (const farmer of seedFarmers) {
    const passwordHash = await hashPassword(farmer.password || 'farmer123');
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO farmers
          (id, full_name, mobile, email, password_hash, village, district, state, preferred_language,
           farming_experience, main_crops, photo_url, active, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        farmer.id,
        farmer.fullName,
        farmer.mobile,
        farmer.email || '',
        passwordHash,
        farmer.village,
        farmer.district,
        farmer.state,
        farmer.preferredLanguage,
        farmer.farmingExperience,
        JSON.stringify(farmer.mainCrops || []),
        farmer.photoUrl || '',
        farmer.active ? 1 : 0,
        farmer.createdAt,
      ),
    );
  }

  for (const crop of seedCrops) {
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO crops
          (id, farmer_id, crop_name, category_id, image, quantity, unit, expected_price, price_unit,
           harvest_date, village, district, description, status, moderation_status, moderation_note, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        crop.id,
        crop.farmerId,
        crop.cropName,
        crop.categoryId,
        crop.image || '',
        crop.quantity,
        crop.unit,
        crop.expectedPrice,
        crop.priceUnit,
        crop.harvestDate,
        crop.village,
        crop.district,
        crop.description,
        crop.status,
        crop.moderationStatus || 'active',
        crop.moderationNote || '',
        crop.createdAt,
        crop.updatedAt || null,
      ),
    );
  }

  for (const buyer of seedBuyers) {
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO buyers
          (id, business_name, business_category, contact_person, phone, whatsapp, address, village, district, state,
           required_crops, quantity_required, quantity_unit, expected_price, price_unit, preferred_location,
           requirement_description, description, verification_status, requirement_status, expiry_date,
           latitude, longitude, is_sample, source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        buyer.id,
        buyer.businessName,
        buyer.businessCategory,
        buyer.contactPerson,
        buyer.phone,
        buyer.whatsapp,
        buyer.address,
        buyer.village,
        buyer.district,
        buyer.state,
        JSON.stringify(buyer.requiredCrops || []),
        buyer.quantityRequired,
        buyer.quantityUnit,
        buyer.expectedPrice && buyer.expectedPrice > 0 ? buyer.expectedPrice : null,
        buyer.priceUnit || 'quintal',
        buyer.preferredLocation,
        buyer.requirementDescription,
        buyer.description,
        buyer.verificationStatus,
        buyer.requirementStatus,
        buyer.expiryDate,
        buyer.latitude ?? null,
        buyer.longitude ?? null,
        buyer.isSample ? 1 : 0,
        buyer.source || (buyer.isSample ? 'sample' : 'admin'),
        buyer.createdAt,
        buyer.updatedAt || null,
      ),
    );
  }

  for (const suggestion of seedSuggestions) {
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO buyer_suggestions
          (id, farmer_id, farmer_name, business_name, contact_person, phone, whatsapp, business_category,
           business_address, village, district, state, required_crops, quantity_required, quantity_unit,
           expected_price, additional_info, consent, status, reviewer_note, reviewed_by, reviewed_at,
           published_buyer_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        suggestion.id,
        suggestion.farmerId,
        suggestion.farmerName,
        suggestion.businessName,
        suggestion.contactPerson,
        suggestion.phone,
        suggestion.whatsapp,
        suggestion.businessCategory,
        suggestion.businessAddress,
        suggestion.village,
        suggestion.district,
        suggestion.state,
        JSON.stringify(suggestion.requiredCrops || []),
        suggestion.quantityRequired,
        suggestion.quantityUnit,
        suggestion.expectedPrice && suggestion.expectedPrice > 0 ? suggestion.expectedPrice : null,
        suggestion.additionalInfo,
        suggestion.consent ? 1 : 0,
        suggestion.status,
        suggestion.reviewerNote || '',
        suggestion.status === 'pending' ? null : 'admin-1',
        suggestion.reviewedAt || null,
        suggestion.publishedBuyerId || null,
        suggestion.createdAt,
      ),
    );
  }

  for (const price of seedMarketPrices) {
    statements.push(
      env.DB.prepare(
        `INSERT OR IGNORE INTO market_prices
          (id, crop_name, category_id, market_name, location, district, min_price, max_price, modal_price, unit,
           last_updated, source, is_sample)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        price.id,
        price.cropName,
        price.categoryId,
        price.marketName,
        price.location,
        price.district,
        price.minPrice,
        price.maxPrice,
        price.modalPrice,
        price.unit,
        price.lastUpdated,
        price.source,
        price.isSample ? 1 : 0,
      ),
    );
  }

  statements.push(
    env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('seed_version', ?)").bind(
      `v1:${now}`,
    ),
  );

  await batchChunks(env, statements);
}

async function seedAdmin(env: Env): Promise<void> {
  const existing = await env.DB.prepare('SELECT COUNT(*) AS count FROM admins').first<{ count: number }>();
  if (existing && existing.count > 0) return;
  if (!env.ADMIN_PASSWORD) return; // Configured as a Worker secret; never hard-coded.
  const email = (env.ADMIN_EMAIL || 'admin@agropulse.in').trim().toLowerCase();
  const passwordHash = await hashPassword(env.ADMIN_PASSWORD);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO admins (id, name, email, password_hash, role, active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind('admin-1', 'AgroPulse Admin', email, passwordHash, 'admin', 1, new Date().toISOString())
    .run();
}

async function migrate(env: Env): Promise<void> {
  await env.DB.batch(SCHEMA.map((statement) => env.DB.prepare(statement)));
  const seeded = await env.DB.prepare("SELECT value FROM settings WHERE key = 'seed_version'").first();
  if (!seeded) {
    await seedDatabase(env);
  }
  await seedAdmin(env);
}

let ready: Promise<void> | null = null;

/** Creates tables and seeds sample data once per Worker isolate (idempotent). */
export function ensureDatabase(env: Env): Promise<void> {
  if (!ready) {
    ready = migrate(env).catch((error) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}
