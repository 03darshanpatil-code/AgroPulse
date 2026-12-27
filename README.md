# AgroPulse

**Connecting Farmers. Growing Opportunities.**

AgroPulse is a full-stack, multilingual web application for farmers and agricultural buyers. Farmers can list the crops they have for sale, find buyers and their requirements, check market prices, and suggest new buyers. Administrators can verify buyers, review buyer suggestions, manage categories and listings, and help farmers recover access to their accounts.

**Production application:** https://agropulse-02lh94.freebuff.site

---

## Table of contents

- [Project overview](#project-overview)
- [Problem statement](#problem-statement)
- [Key features](#key-features)
- [Technology stack](#technology-stack)
- [Frontend architecture](#frontend-architecture)
- [Backend architecture](#backend-architecture)
- [Database architecture](#database-architecture)
- [Authentication and security](#authentication-and-security)
- [Installation](#installation)
- [Environment variable setup](#environment-variable-setup)
- [Development instructions](#development-instructions)
- [Build instructions](#build-instructions)
- [Deployment instructions](#deployment-instructions)
- [API overview](#api-overview)
- [Tests](#tests)
- [Project structure](#project-structure)
- [Project screenshots](#project-screenshots)
- [Demo data and sample market prices](#demo-data-and-sample-market-prices)
- [Remaining limitations](#remaining-limitations)
- [Photo credits](#photo-credits)

---

## Project overview

AgroPulse connects farmers with nearby buyers. A farmer can register in one of six languages, manage a simple profile, publish crop listings with photos, browse a verified buyer directory, see buyer requirements, and view market prices. Farmers can also suggest a buyer they know. An administrator reviews each suggestion before it becomes a public buyer record.

The application is a single Cloudflare Worker. It serves the React single-page app as static assets and handles all `/api/*` requests with a Hono router. Data is stored in Cloudflare D1 (SQLite) and uploaded images are stored in Cloudflare R2.

## Problem statement

Small and marginal farmers often depend on local traders and do not know who else is buying their crop, what quantity those buyers need, or what price is reasonable. Contact details and buyer requirements are scattered across phone contacts, paper notes and word of mouth. Farmers also need simple tools in their own language and on low-cost mobile phones.

AgroPulse addresses this with:

- a simple, mobile-first farmer portal in six Indian languages;
- a structured directory of buyers with crop requirements, quantity, price range and verification status;
- a safe workflow for farmers to suggest buyers, which an admin reviews before publishing;
- crop listing management with photos and moderation;
- transparent market price information with a clear label when data is sample data.

## Key features

### Farmer portal

- Register and sign in with mobile number or email.
- Six languages: English, Kannada, Hindi, Telugu, Tamil and Marathi. The language can be changed at any time and is saved to the profile.
- Dashboard with crop counts, active buyers, category count and quick actions.
- **My Crops:** add, edit, delete and change the status of crop listings. Each listing includes crop name, category, quantity, unit, expected price, harvest date, location, description and an optional photo.
- **Buyer Directory:** search and filter verified buyers by crop, category, location and requirement status.
- **Buyer Details:** full requirement details, expected price (shown as "Not provided" when missing), contact actions for phone and WhatsApp, and verification badges.
- **Nearby Buyers:** buyers sorted by approximate distance using the farmer's location.
- **Suggest a Buyer:** submit a buyer you know. Consent is required. Duplicate suggestions are blocked.
- **Market Prices:** crop price cards with minimum, maximum and modal price, filterable by crop and market.
- **Profile and Settings:** update profile, photo, preferred language, and change password.
- **Forgot password:** sends a reset request to the admin, who issues a temporary password.

### Admin portal

- **Admin Dashboard:** summary counts and recent activity.
- **Farmers:** view all farmers, activate or deactivate accounts, and handle password reset requests.
- **Buyers:** create, edit and delete buyers; change verification status and requirement status.
- **Buyer Suggestions:** approve (publishes a new buyer record) or reject with a note.
- **Crop Categories:** create, edit and delete categories.
- **Crop Listings:** view all crops and moderate them (active, flagged, removed).
- **Admin Settings:** change the admin password.

### Platform features

- Responsive layout tested from 360 px to 1280 px wide.
- Accessible forms with clear validation messages in all six languages.
- Image upload with type, size and file-signature checks.
- Server-side validation for all write operations.
- Sample data clearly labelled in the UI and database (`isSample`, `source`).

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, React Router 6, Tailwind CSS 3, Framer Motion, Recharts, Lucide icons |
| Internationalisation | i18next, react-i18next, six dictionaries (`en`, `kn`, `hi`, `te`, `ta`, `mr`) |
| Backend | Cloudflare Workers, Hono 4, TypeScript bundled with esbuild |
| Database | Cloudflare D1 (SQLite-compatible) |
| File storage | Cloudflare R2 |
| Authentication | Custom cookie sessions, PBKDF2-SHA256 password hashing (Web Crypto) |
| Tests | Node.js scripts for API tests and production smoke tests |
| Deployment | Convex-free single Worker with static assets (`sites.manifest.json`, Wrangler) |

## Frontend architecture

```
src/
├── App.tsx                  Route table, lazy-loaded portal pages
├── main.tsx                 App entry
├── index.css                Tailwind base styles
├── pages/
│   ├── Landing.tsx          Public landing page
│   ├── NotFound.tsx
│   ├── auth/                FarmerLogin, FarmerRegister, ForgotPassword, AdminLogin
│   ├── farmer/              Dashboard, MyCrops, CropFormPage, BuyerDirectory, BuyerDetails,
│   │                        NearbyBuyers, SuggestBuyer, MarketPrices, Profile, Settings
│   └── admin/               AdminDashboard, AdminFarmers, AdminBuyers, AdminSuggestions,
│                            AdminCategories, AdminListings, AdminSettings
├── components/
│   ├── layout/              FarmerLayout, AdminLayout, AuthLayout, FarmerTopbar
│   ├── routing/             RequireFarmer, RequireAdmin, ScrollToTop
│   └── ui/                  Buttons, fields, badges, modal, confirm dialog, photo picker, etc.
├── context/                 AuthContext, DataContext, ToastContext
├── services/                Typed API client modules (auth, crops, buyers, categories,
│                            suggestions, market, farmers, uploads, storage)
├── i18n/                    Language dictionaries and i18next setup
├── data/                    Categories, constants and demonstration seed data
├── types/                   Shared TypeScript models
└── utils/                   Formatting and image helpers
```

- The app is a single-page application. Routes are split into public pages, a guarded farmer portal under `/app`, and a guarded admin portal under `/admin`.
- `RouteGuards.tsx` redirects unauthenticated users to the correct login page and checks roles.
- `AuthContext` restores the session from `GET /api/auth/session` on load. `DataContext` loads and caches portal data.
- All data comes from `/api` endpoints through service modules. There is no mock backend in the deployed app.
- Language text lives in `src/i18n/{en,kn,hi,te,ta,mr}.ts`. All six files have the same key set (929 keys each).
- Portal pages are lazy-loaded to keep the first load light.

## Backend architecture

```
worker/
├── entry.ts    Worker entry: accepts proxied frontend origins, then calls the app
├── index.ts    Hono app: middleware, validation, all API routes, static asset fallback
├── db.ts       Schema, automatic migration, demo seed, admin seed
├── auth.ts     PBKDF2 hashing, sessions, cookies, role checks
└── env.ts      Env bindings and auth types
```

- The Worker serves the built frontend from `dist/` and handles API routes under `/api/*`.
- Every API request runs through a middleware that applies database migration once per isolate, enforces a same-origin check on write methods, and reads the session cookie into the request context.
- Request payloads are parsed and validated on the server. Numeric ranges, units, dates, phone numbers, enum fields and image references are checked before any database write.
- Uploaded images go to the R2 bucket under `crops/<uuid>.<ext>` and are served through `GET /api/files/*`.
- Unknown `/api/*` routes return JSON 404. Other GET routes fall back to the SPA `index.html`.

## Database architecture

Cloudflare D1 stores all application data. The schema is in `worker/db.ts` and copied to `migrations/0001_initial_schema.sql`.

Tables: `settings`, `farmers`, `admins`, `sessions`, `password_reset_requests`, `categories`, `crops`, `buyers`, `buyer_suggestions`, `market_prices`.

Key points:

- Foreign keys link crops and suggestions to farmers, crops to categories, and suggestions to the published buyer record.
- Check constraints protect units, statuses, prices and quantities.
- Unique indexes prevent duplicate farmer mobile numbers, emails, admin emails and category names.
- Buyers have `is_sample` and `source` (`sample`, `admin`, `suggestion`) so demonstration records are always identifiable.
- Market prices have `is_sample` and a `source` text field. Seed rows are sample data.
- See [docs/DATABASE.md](docs/DATABASE.md) for setup, migration rules and seed details. Do not commit or export the live production database.

## Authentication and security

- Passwords are hashed with PBKDF2-SHA256, 100,000 iterations and a random 16-byte salt. Plain-text passwords are never stored.
- Sessions use a random token in an `HttpOnly`, `SameSite=Lax` cookie. On HTTPS the cookie is also `Secure`. The database stores only the SHA-256 hash of the token.
- Sessions expire after 7 days. Expired sessions are removed. A deactivated farmer's session is revoked on the next request.
- Login is available for farmers (mobile or email) and admins (email). Responses never include password hashes.
- Changing a password requires the current password on the server. A successful change keeps the current session and revokes all other sessions for that account.
- Admin password reset issues a one-time temporary password and revokes existing farmer sessions.
- Role checks protect every admin endpoint. A farmer receives `403` on admin routes.
- Farmer data is isolated: a farmer cannot read, edit, delete or change the status of another farmer's crops or suggestions (returns `404`).
- Write requests from another origin are rejected (`403`). A reverse proxy that forwards the public frontend host in `X-Forwarded-Host` is accepted only when that host matches the `Origin` header. Extra trusted frontend hosts can be listed in `ALLOWED_ORIGINS`.
- Uploads require a signed-in session, an allowed image type, a valid image signature, and a size limit of 5 MB. Keys are validated before R2 lookup.
- The admin account is created from Worker secrets (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). No password is hard-coded in source code.
- Secret files (`.dev.vars`, `.env`, `*.local`, credential files, local Wrangler state, build output) are excluded by `.gitignore`.

## Installation

Requirements:

- Node.js 18 or later (Node 20 recommended)
- npm
- A Cloudflare account for deployment (not needed for local development)
- Wrangler (installed as a dev dependency)

```bash
git clone https://github.com/03darshanpatil-code/AgroPulse.git
cd AgroPulse
npm install
cp .dev.vars.example .dev.vars
# Open .dev.vars and replace the placeholder values.
```

## Environment variable setup

Configuration is provided through Worker bindings and secrets, not through committed files.

| Name | Type | Where | Description |
| --- | --- | --- | --- |
| `DB` | D1 binding | `wrangler.toml` / deployment config | Application database. |
| `FILES` | R2 binding | `wrangler.toml` / deployment config | Uploaded crop and profile images. |
| `ADMIN_EMAIL` | Secret or variable | `.dev.vars` locally; Worker secret in production | Email for the first admin account. |
| `ADMIN_PASSWORD` | Secret | `.dev.vars` locally; Worker secret in production | Password for the first admin account. Use a long random value. |
| `ALLOWED_ORIGINS` | Variable (optional) | `.dev.vars` locally; Worker variable in production | Comma-separated public frontend hosts or origins allowed to make API writes through a reverse proxy, for example the Vercel domain. |
| `API_BASE` | Test variable | Shell environment only | Base URL for `scripts/test-api.mjs`. Defaults to `http://127.0.0.1:8787`. |

Templates with placeholder values: [`.dev.vars.example`](.dev.vars.example) and [`.env.example`](.env.example).

Set production secrets with Wrangler:

```bash
npx wrangler secret put ADMIN_EMAIL
npx wrangler secret put ADMIN_PASSWORD
```

Never commit `.dev.vars`, `.env`, real credentials, session tokens or private keys. The `.gitignore` excludes them.

## Development instructions

1. Start the local Worker with local D1 and R2:

   ```bash
   npm run build:worker
   npx wrangler dev
   ```

   The Worker listens on `http://127.0.0.1:8787`. It creates the local database tables and demo seed automatically on the first API request.

2. In a second terminal, start the Vite dev server:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3001`. Vite proxies `/api` to `http://127.0.0.1:8787`.

Demo farmer login: `farmer@agropulse.in` / `farmer123`.

Admin login: use the `ADMIN_EMAIL` and `ADMIN_PASSWORD` values from your local `.dev.vars`.

## Build instructions

```bash
npm run typecheck     # TypeScript check
npm run build         # Type-check, build frontend to dist/
npm run build:worker  # Bundle Worker to worker-dist/index.js
npm run build:all     # Frontend build and Worker build
```

Build output (`dist/`, `worker-dist/`, `*.tsbuildinfo`) is generated and ignored by Git.

## Deployment instructions

AgroPulse deploys as one Cloudflare Worker with static assets.

### Cloudflare Workers (Wrangler)

1. Build both bundles:

   ```bash
   npm run build:all
   ```

2. Create a D1 database and an R2 bucket in your Cloudflare account.
3. Update `wrangler.toml` with your real route/account settings, the D1 `database_id`, the R2 bucket name, and the static assets directory (`dist`).
4. Set the admin secrets:

   ```bash
   npx wrangler secret put ADMIN_EMAIL
   npx wrangler secret put ADMIN_PASSWORD
   ```

5. Deploy:

   ```bash
   npx wrangler deploy
   ```

### Freebuff Sites

`sites.manifest.json` describes the deployment used for the production app:

- entrypoint module: `worker-dist/index.js`
- static assets: `dist/`
- SPA fallback: enabled

Build the project, set the `ADMIN_EMAIL` and `ADMIN_PASSWORD` secrets in the deployment dashboard, bind D1 as `DB` and R2 as `FILES`, then deploy.

### Vercel frontend with the Cloudflare Worker backend

The repository also builds as a Vercel project. Vercel serves the static frontend from `dist/`; the Cloudflare Worker stays the only backend and keeps the existing D1 database and R2 bucket.

`vercel.json` does two things:

1. Rewrites every `/api/*` request (path and query string) to the Worker at `https://agropulse-02lh94.freebuff.site/api/*`.
2. Sends all other routes to `/index.html` for the single-page app.

The frontend keeps using relative `/api/...` URLs. The session cookie is therefore set on the Vercel domain and stays `HttpOnly`, `SameSite=Lax` and `Secure`. Uploaded images are stored in R2 and served through the same rewrite at `/api/files/...`.

When Vercel proxies a write request, the Worker receives the Vercel host in `X-Forwarded-Host` and the same host in `Origin`. The Worker entry `worker/entry.ts` accepts that request without turning off the same-origin check. Keep the Vercel project's **Deployment Protection** off (or limited to preview deployments) so the public app and its API stay reachable.

### Production deployment

- URL: **https://agropulse-02lh94.freebuff.site**
- The Worker secret `ADMIN_PASSWORD` is set in the deployment dashboard, not in the repository.
- After a password rotation, redeploy so the Worker uses the updated secret.
- Run only the read-only smoke test against production. Never run the mutating API test suite against production.

## API overview

All endpoints are under `/api`. JSON is returned for errors in the form `{ "error": { "code": "..." } }`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | Health check. |
| POST | `/auth/farmer/register` | Public | Register a farmer and start a session. |
| POST | `/auth/farmer/login` | Public | Farmer login with mobile or email. |
| POST | `/auth/admin/login` | Public | Admin login with email. |
| POST | `/auth/logout` | Any | End the current session. |
| GET | `/auth/session` | Any | Return the current session or `null`. |
| POST | `/auth/forgot-password` | Public | Create a password reset request. |
| POST | `/auth/change-password` | Signed in | Verify current password, change it, revoke other sessions. |
| PUT | `/farmers/me` | Farmer | Update own profile. |
| GET | `/categories` | Signed in | List categories. |
| POST, PUT, DELETE | `/categories`, `/categories/:id` | Admin | Manage categories. |
| GET | `/crops` | Signed in | List crops (farmer sees own; admin sees all). |
| GET | `/crops/:id` | Signed in | Read one crop (owner or admin). |
| POST, PUT, DELETE | `/crops`, `/crops/:id` | Farmer | Create, edit and delete own crop. |
| PATCH | `/crops/:id/status` | Farmer | Change own crop status. |
| PATCH | `/admin/crops/:id/moderation` | Admin | Set moderation status and note. |
| GET | `/buyers` | Signed in | Buyer directory. |
| GET | `/buyers/:id` | Signed in | Buyer details. |
| POST, PUT, DELETE | `/buyers`, `/buyers/:id` | Admin | Manage buyers. |
| PATCH | `/buyers/:id/verification` | Admin | Set verification status. |
| PATCH | `/buyers/:id/requirement` | Admin | Set requirement status. |
| GET | `/suggestions` | Farmer | List own suggestions. |
| POST | `/suggestions` | Farmer | Submit a buyer suggestion (consent required). |
| POST | `/admin/suggestions/:id/approve` | Admin | Approve and publish as buyer. |
| POST | `/admin/suggestions/:id/reject` | Admin | Reject with a note. |
| GET | `/admin/farmers` | Admin | List farmers. |
| PATCH | `/admin/farmers/:id/active` | Admin | Activate or deactivate a farmer. |
| GET | `/admin/password-requests` | Admin | List reset requests. |
| POST | `/admin/password-requests/:id/reset` | Admin | Issue a temporary password. |
| GET | `/market-prices` | Public | List market prices (currently sample data). |
| POST | `/uploads` | Signed in | Upload an image to R2 (max 5 MB, PNG/JPEG/WebP). |
| GET | `/files/*` | Public | Serve an uploaded image from R2. |

## Tests

Two Node.js scripts are included.

### API test suite (mutating)

`scripts/test-api.mjs` runs 93 checks: auth, roles, cross-farmer isolation, crops, uploads, buyers, suggestions, password reset, password change, session revocation and origin checks.

It reads `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.dev.vars` and creates/updates records. Run it only against local or preview:

```bash
API_BASE=http://127.0.0.1:8787 node scripts/test-api.mjs
```

Do **not** run it against production.

### Production smoke test (read-only)

`scripts/smoke-prod.mjs` runs 33 read-only checks against the production URL: frontend serving, health, cookie flags, access control, data presence and that no hashes leak in responses. It reads credentials from `.dev.vars`. It changes no application data.

```bash
node scripts/smoke-prod.mjs
```

## Project structure

```
.
├── docs/                    DATABASE.md and supporting documentation
├── migrations/              SQL copy of the D1 schema
├── public/                  Favicon and crop/market images
├── scripts/                 API test suite and read-only production smoke test
├── src/                     React + TypeScript frontend
├── worker/                  Cloudflare Worker backend (Hono)
├── .dev.vars.example        Local secret template (placeholders only)
├── .env.example             Environment template (placeholders only)
├── .gitignore               Excludes secrets, local state and build output
├── index.html               Vite HTML entry
├── package.json             Scripts and dependencies
├── sites.manifest.json      Deployment manifest (Worker module + static assets)
├── tsconfig*.json           TypeScript configuration
├── vercel.json              Vercel config: /api/* rewrite to the Worker, SPA fallback
├── vite.config.ts           Vite configuration and /api dev proxy
├── tailwind.config.js       Tailwind configuration
├── postcss.config.js        PostCSS configuration
└── wrangler.toml            Local Worker/D1/R2 binding configuration
```

## Project screenshots

| Screen | Image |
| --- | --- |
| Landing page | ![AgroPulse landing page](preview-landing.png) |
| Farmer dashboard | ![Farmer dashboard](preview-dashboard.png) |
| Market prices | ![Market prices](preview-market.png) |
| Nearby buyers | ![Nearby buyers](preview-nearby.png) |
| Admin dashboard | ![Admin dashboard](preview-admin.png) |
| Kannada mobile view | ![Kannada mobile dashboard](preview-kannada-mobile.png) |
| Crop challenges | ![Crop challenges](preview-challenges.png) |

> Note: the screenshots show the UI demo build used during design. Labels and counts can differ from the current deployed application.

## Demo data and sample market prices

- The project includes clearly labelled demonstration seed records in `src/data/mockData.ts`. Demo buyers carry `isSample: true` and `source: 'sample'`; the UI shows a "Sample" badge.
- **Market prices currently use labelled sample data, not live mandi feeds.** Every seed market price row has `isSample: true` with a source that includes "sample". The Market Prices page shows a sample-data notice. Live mandi integration is not part of this release.
- Demo farmer accounts use the password `farmer123` for development only. Production admin credentials are supplied through Worker secrets and are not in this repository.
- The live production D1 database is not part of this repository. Do not export or commit real farmer data, buyer contacts, passwords or session data.

## Remaining limitations

- Market prices are sample data and are not connected to live mandi or Agmarknet feeds.
- Forgot password is admin-assisted. No email or SMS gateway is configured.
- There is one admin role; multiple admin roles and an admin management screen are not included.
- Phone and WhatsApp buttons open the device dialler or WhatsApp link; the app does not place calls or send messages itself.
- Distance for Nearby Buyers is straight-line distance from coordinates, not road distance.
- The seed data and the production deployment are separate. Production data must be managed through the deployed admin panel only.

## Photo credits

See [src/photo-credits.md](src/photo-credits.md) for image licences and credits.
