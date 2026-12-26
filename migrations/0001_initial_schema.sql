-- AgroPulse initial schema (Cloudflare D1 / SQLite).
-- This file mirrors the SCHEMA statements in worker/db.ts.
-- The Worker also applies these statements automatically with CREATE TABLE IF NOT EXISTS
-- on first request, so a normal deployment does not need a manual migration step.

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS farmers (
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
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_farmers_mobile ON farmers(mobile);
CREATE UNIQUE INDEX IF NOT EXISTS idx_farmers_email ON farmers(lower(email)) WHERE email <> '';

CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_email ON admins(lower(email));

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_type TEXT NOT NULL CHECK (user_type IN ('farmer', 'admin')),
  user_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_type, user_id);

CREATE TABLE IF NOT EXISTS password_reset_requests (
  id TEXT PRIMARY KEY,
  farmer_id TEXT NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  created_at TEXT NOT NULL,
  completed_at TEXT,
  completed_by TEXT
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_name ON categories(lower(name));

CREATE TABLE IF NOT EXISTS crops (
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
);

CREATE INDEX IF NOT EXISTS idx_crops_farmer ON crops(farmer_id);

CREATE TABLE IF NOT EXISTS buyers (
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
);

CREATE INDEX IF NOT EXISTS idx_buyers_name ON buyers(lower(business_name));

CREATE TABLE IF NOT EXISTS buyer_suggestions (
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
);

CREATE INDEX IF NOT EXISTS idx_suggestions_farmer ON buyer_suggestions(farmer_id);

CREATE TABLE IF NOT EXISTS market_prices (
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
);
