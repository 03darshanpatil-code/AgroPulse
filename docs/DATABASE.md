# AgroPulse Database Guide

AgroPulse uses **Cloudflare D1** (SQLite-compatible) for application data and **Cloudflare R2** for uploaded images.

- Schema definition: `worker/db.ts` (the `SCHEMA` array).
- SQL copy of the initial schema: `migrations/0001_initial_schema.sql`.
- Automatic migration and seed code: `worker/db.ts` (`migrate`, `seedDatabase`, `seedAdmin`).
- Demo seed data: `src/data/mockData.ts` (`seedFarmers`, `seedCrops`, `seedBuyers`, `seedSuggestions`, `seedMarketPrices`, `seedCategories`).

## How the schema is applied

1. `ensureDatabase()` runs once per Worker isolate when an API request arrives.
2. It runs every statement in `SCHEMA` with `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`. This is the migration step. It is safe to run again.
3. If the `settings` table has no `seed_version` row, it inserts the demo seed records with `INSERT OR IGNORE`.
4. If the `admins` table is empty and the `ADMIN_PASSWORD` secret is set, it creates the first admin account with the `ADMIN_EMAIL` address.

No manual database migration is needed for a fresh deployment. For a new schema change, add an idempotent statement to `SCHEMA` in `worker/db.ts` and add the matching SQL to a new file in `migrations/` (for example `migrations/0002_<change>.sql`).

## Tables

| Table | Purpose |
| --- | --- |
| `settings` | Small key/value store, including `seed_version`. |
| `farmers` | Farmer accounts, profile details, preferred language, active flag, PBKDF2 password hash. |
| `admins` | Admin accounts with PBKDF2 password hash. The seed creates one admin from environment secrets. |
| `sessions` | Server-side sessions. Only a SHA-256 hash of each session token is stored. |
| `password_reset_requests` | Farmer "forgot password" requests. An admin completes them and issues a temporary password. |
| `categories` | Crop categories used by crop listings. |
| `crops` | Farmer crop listings with quantity, price, unit, status and moderation fields. |
| `buyers` | Buyer directory with requirements, contact details, verification status, requirement status and `is_sample` / `source` flags. |
| `buyer_suggestions` | Buyers suggested by farmers. They stay pending until an admin approves or rejects them. |
| `market_prices` | Market price rows. Seed rows use `is_sample = 1` and a source that contains "sample". |

## Demo data labels

- Demo farmers are the `farmer-demo`, `farmer-2`, `farmer-3` and `farmer-4` records. The demo login is `farmer@agropulse.in` with password `farmer123`. The `farmer-3` account is inactive by design to show the inactive-account path.
- Demo buyers have `isSample: true` and `source: 'sample'`. The UI shows a "Sample" badge. The sample flag is separate from `verificationStatus`.
- Demo market prices have `isSample: true` and a `source` value that includes "sample". They are **not live mandi feeds**.
- Demo suggestions show pending, approved and rejected states.

## Local database setup

D1 and R2 are emulated locally by Wrangler:

```bash
npm install
cp .dev.vars.example .dev.vars   # then replace the placeholder values
npm run build
npm run build:worker
npx wrangler d1 execute agropulse-local --local --file=migrations/0001_initial_schema.sql
npx wrangler dev                 # Worker + local D1 + local R2 on http://127.0.0.1:8787
```

The Worker also applies the schema and seed automatically on the first API request, so the `d1 execute` step is optional for local use. Local state is stored in `.wrangler/` and is not committed.

## Production database setup

1. Create a D1 database and an R2 bucket in the Cloudflare dashboard or with Wrangler.
2. Add the `DB` (D1) and `FILES` (R2) bindings in the deployment configuration.
3. Set the Worker secrets `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the Cloudflare dashboard or with Wrangler.
4. Deploy the Worker. The first API request applies the schema and seed.

## Rules for this repository

- Never export or commit the live production database.
- Never commit real farmer information, buyer contacts, passwords, hashes or session data.
- Use the demo seed records in `src/data/mockData.ts` for development and tests.
- Do not run the full API test suite (`scripts/test-api.mjs`) against production. It creates and changes records. Run it against a local or preview environment only.
