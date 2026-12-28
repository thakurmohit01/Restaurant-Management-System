# Kesari Frontend / Backend Restructure Design

**Date:** 2026-12-28
**Status:** Draft (pending user approval)

## 1. Intent & Why
Reorganize the Kesari Restaurant Management System into a clean, modular monorepo modeled after a strict `frontend/` + `backend/` separation with root npm workspaces and a unified dev launcher (`scripts/dev.mjs`):
- Everything belonging to the React client lives inside `frontend/` (source, modular components, modular CSS, static assets, Vite build config, `.env.example`, and frontend `package.json`).
- Everything belonging to the Express/PostgreSQL server lives inside `backend/` (Express app, routes, middleware, services, DB repositories, PDF reports, restaurant config, `supabase/schema.sql`, runtime `data/`, `.env`, `.env.example`, and backend `package.json`).
- Both apps can run together locally via one command (`scripts/dev.mjs`) or deploy completely independently (static frontend host + standalone API backend).

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- Separate `frontend/` and `backend/` into distinct workspace packages with independent `package.json` files and zero cross-boundary source coupling.
- Move all backend-owned root files (`supabase/schema.sql`, `.env`, `.env.example`, `local-postgres/`, `local-reports/`, `supabase-reports/`) into `backend/` without losing existing `ADMIN_PASSWORD` / `STAFF_PASSWORD` values or local PGlite data.
- Switch cloud Supabase access from raw Postgres wire protocol (`pg` + `SUPABASE_DB_URL` + `SUPABASE_CA_FILE`) to `@supabase/supabase-js` using `SUPABASE_URL` + `SUPABASE_SECRET_KEY`, backed by `SECURITY DEFINER` Postgres RPC functions in `backend/supabase/schema.sql` so local `PGlite` and cloud Supabase execute the exact same SQL logic with zero user-facing functionality changes.
- Migrate `frontend/` to Vite (`vite` + `@vitejs/plugin-react`) with HMR, `/api` dev/preview proxying, modular CSS, and `VITE_API_URL` support.
- Prefix all backend HTTP routes under `/api/*` and configure CORS + `HttpOnly` `SameSite=Lax` cookie auth designed for same-origin `/api` proxying or same-site subdomains (reliable on iOS Safari).
- Decompose oversized modules (`Reception.jsx`, `Admin.jsx`, `shared.jsx`, `style.css`, `database.js`, `app.js`) into focused, readable files.
- Fold in concrete, behavior-preserving structural bug fixes uncovered during code analysis (revision tracking on `save()`, safe cookie parsing, input validation before DB lookup, constant-time password checks, expired session/rate-limit pruning, PDF header page-break fix, invalid `/t/:n` error state, graceful shutdown, deterministic `__dirname` paths).
- Update `tests/restaurant.test.js` and `README.md` to match and verify the restructured two-server architecture end-to-end.

### Non-Goals
- **No feature changes or visual redesign**: All four pages (`Home`, `Guest`, `Reception`, `Admin`), workflows, visual styles, and user-facing copy stay functionally equivalent.
- **No table/data migration**: Keep `kesari_private.visits`, `kesari_private.settings`, `kesari_private.photos`, and the existing menu tuple JSON format intact (only adding `SECURITY DEFINER` RPC functions in `backend/supabase/schema.sql`) so existing `local-postgres/` and Supabase tables work without migrating data.
- **No TypeScript rewrite**: Keep backend in CommonJS JavaScript and frontend in ESM JSX/JavaScript.
- **No unrelated cloud tooling**: Do not add Vercel serverless shims, SSR prerendering, Cloudinary, or third-party auth providers.
- **No direct cross-site third-party cookie auth**: Production deployments must use either a same-origin `/api` proxy or same-site subdomains (e.g., `app.example.com` + `api.example.com`) so `HttpOnly` cookies stay first-party on iOS Safari and Firefox.

### Anti-Goals
- Leaving backend files (`.env`, `supabase/`, `local-postgres/`, `*-reports/`, `admin.key`, `staff.key`) scattered in the repository root.
- Breaking existing printed table QR paths (`/t/1`..`/t/12`) — QR links must remain frontend `/t/:n` URLs.
- Introducing `cwd`-dependent path bugs when running commands from root vs `backend/` vs `frontend/`.
- Breaking or weakening existing security controls (CSP, `X-Kesari: 1` CSRF check, IP+cookie guest locking, optimistic locking, exact bill settlement checks).

## 3. Approaches Considered

| Approach | Summary | Trade-offs |
| --- | --- | --- |
| 1. npm Workspaces + Single Server | Separate `frontend/` and `backend/` packages, but Express still serves built frontend static files on one port. | Simple single process, but frontend and backend remain coupled at runtime. |
| 2. Folder Split Only (Single `package.json`) | Move files into `frontend/` and `backend/`, keep one root `package.json`. | Zero lockfile/workspace changes, but dependencies remain mixed at root. |
| 3. **Independent Frontend & Backend Workspaces + Two Servers (Chosen)** | Root npm workspaces + `scripts/dev.mjs` launcher, standalone Vite `frontend/` (`:5173`) and standalone Express API `backend/` (`:3220`) with `/api` prefix, dev/preview proxy, and CORS. | Cleanest separation and independent deployability, matching the user's preferred monorepo layout. Adds Vite dev dependencies and requires proxy/CORS wiring + E2E test updates. |

## 4. Target Directory & File Structure

```text
resturant management system/
├── package.json                       # Root npm workspaces (["frontend", "backend"]), E2E/format devDeps & unified scripts
├── package-lock.json
├── .gitignore                         # Updated for backend/.env, backend/data/*, frontend/dist, etc.
├── README.md                          # Updated setup, dev, preview, production, and architecture docs
├── scripts/
│   └── dev.mjs                        # Starts backend (:3220) + frontend (:5173) together; supports --local for PGlite preview
├── frontend/
│   ├── package.json                   # "type": "module", react, react-dom, vite, @vitejs/plugin-react
│   ├── vite.config.js                 # React plugin, dev & preview /api proxy (target via API_PROXY_TARGET || http://127.0.0.1:3220)
│   ├── index.html                     # Vite SPA entry
│   ├── .env.example                   # VITE_API_URL= (empty when proxied)
│   ├── public/
│   │   ├── dishes.png
│   │   └── feast.png
│   ├── dist/                          # Vite production build output (gitignored)
│   └── src/
│       ├── main.jsx                   # createRoot + CSS imports + mounts <App />
│       ├── App.jsx                    # Path routing (/ , /admin, /reception, /t/:n) & session/polling/SSE state
│       ├── api/
│       │   └── client.js              # api(), apiUrl(), createStaffEvents() with VITE_API_URL + credentials handling
│       ├── utils/
│       │   └── format.js              # money() and elapsed() (single source of truth)
│       ├── styles/
│       │   ├── base.css               # Reset, typography, buttons, forms, dialogs, toasts
│       │   ├── layout.css             # Header, hero, grids, responsive & print rules
│       │   ├── menu.css               # Menu dishes, photos, details, spice selector, cart dock
│       │   ├── floor-map.css          # Live floor map, seats, table states, live orders, reception alerts
│       │   └── admin.css              # Menu editor forms, fieldsets, portion rows
│       ├── components/
│       │   ├── common/
│       │   │   ├── Brand.jsx
│       │   │   ├── Dialog.jsx
│       │   │   └── Tabs.jsx
│       │   ├── menu/
│       │   │   ├── Menu.jsx
│       │   │   ├── Bill.jsx
│       │   │   ├── DishOptions.jsx
│       │   │   └── DishPhoto.jsx
│       │   ├── reception/
│       │   │   ├── ReceptionAlerts.jsx
│       │   │   ├── FloorMap.jsx
│       │   │   ├── LiveOrders.jsx
│       │   │   ├── VisitModal.jsx
│       │   │   ├── HistoryTab.jsx
│       │   │   ├── ReportsTab.jsx
│       │   │   └── TableQrTab.jsx
│       │   └── admin/
│       │       └── DishEditorModal.jsx
│       └── pages/
│           ├── HomePage.jsx
│           ├── GuestPage.jsx
│           ├── ReceptionPage.jsx
│           └── AdminPage.jsx
├── backend/
│   ├── package.json                   # "type": "commonjs", express, @supabase/supabase-js, @electric-sql/pglite, pdfkit, qrcode
│   ├── .env                           # Moved from root (gitignored; ADMIN_PASSWORD & STAFF_PASSWORD preserved; SUPABASE_URL & SUPABASE_SECRET_KEY)
│   ├── .env.example                   # Documents SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_PASSWORD, STAFF_PASSWORD, PORT, HOST, FRONTEND_ORIGIN, BASE_URL, HTTPS, TRUST_PROXY, DATA_DIR
│   ├── config/
│   │   └── restaurant.js              # Editable restaurant details & initial seed menu
│   ├── supabase/
│   │   └── schema.sql                 # kesari_private tables/indexes/RLS + public.kesari_* SECURITY DEFINER RPCs (service_role only)
│   ├── data/                          # Runtime storage (gitignored)
│   │   ├── local-postgres/            # Moved from root local-postgres/
│   │   ├── local-reports/             # Moved from root local-reports/
│   │   └── supabase-reports/          # Moved from root supabase-reports/
│   └── server/
│       ├── app.js                     # Express API app wiring (trust proxy, middleware, /api routes, error handler)
│       ├── index.js                   # Server entrypoint (loads backend/.env, DB init, archive scheduler, graceful shutdown)
│       ├── preview.js                 # Local PGlite preview launcher (LOCAL_POSTGRES=1)
│       ├── db/
│       │   ├── client.js              # Unified RPC runner: PGlite (local/test) or @supabase/supabase-js (cloud), init(), close()
│       │   ├── visits.js              # all(), active(), save() (with WeakMap revision update on save)
│       │   ├── menu.js                # getMenu(), updateMenu()
│       │   └── photos.js              # storePhoto(), getPhoto() (base64 RPC bridge over bytea)
│       ├── middleware/
│       │   ├── cors.js                # Configurable FRONTEND_ORIGIN CORS + credentials + OPTIONS preflight
│       │   ├── security.js            # Security headers, default no-store, X-Kesari: 1 + JSON CSRF guard
│       │   ├── cookies.js             # Safe cookie parser (splits on first '=', safe decodeURIComponent)
│       │   ├── auth.js                # requireStaff, requireAdmin middleware
│       │   └── errorHandler.js        # Consistent JSON error responses
│       ├── lib/
│       │   ├── paths.js               # Deterministic paths derived from __dirname (ENV_FILE, SCHEMA_FILE, DATA_DIR, etc.)
│       │   ├── access.js              # Session store (with TTL pruning), timingSafeEqual check, rate limiter (with pruning), cookie options
│       │   ├── visits.js              # IST now() & clean() sanitizer
│       │   ├── menu.js                # validateDetails(), publicMenu()
│       │   ├── requests.js            # Pending table seat requests, TTL expiry & approval lock
│       │   └── receptionEvents.js     # SSE subscriber registry, heartbeat & broadcast
│       ├── routes/
│       │   ├── public.js              # GET /api/health, GET /api/config, GET /api/photos/:id
│       │   ├── guest.js               # POST /api/guest/:action
│       │   ├── staff.js               # POST /api/login, /api/staff/events, /api/staff/data, /api/staff/:action, /api/staff/pdf/:m, /api/staff/qr/:n
│       │   └── admin.js               # POST /api/manage/login, /api/manage/logout, /api/manage/menu, /api/manage/photo
│       └── reports/
│           ├── archive.js             # Monthly PDF archive loop (fetches visits once per pass) & download handler
│           └── report.js              # PDFKit statement renderer (with orphaned-header page-break fix)
└── tests/
    └── restaurant.test.js             # End-to-end Playwright + HTTP + PDF suite spawning backend + Vite preview server
```

## 5. Key Architectural Decisions & Contracts

### 5.1 API Routing & `/api` Prefix
- All backend endpoints move under `/api`:
  - `GET /api/health` -> `{ ok: true }`
  - `GET /api/config`
  - `GET /api/photos/:id` (sets `Cache-Control: public, max-age=31536000, immutable`)
  - `POST /api/guest/:action` (`state`, `help`, `order`)
  - `POST /api/login`
  - `GET /api/staff/events` (SSE stream)
  - `GET /api/staff/data`
  - `POST /api/staff/:action` (`logout`, `approve`, `decline`, `resolve`, `serve`, `pay`, `close`)
  - `GET /api/staff/pdf/:m`
  - `GET /api/staff/qr/:n`
  - `POST /api/manage/login`, `POST /api/manage/logout`, `GET /api/manage/menu`, `POST /api/manage/menu`, `POST /api/manage/photo`
- Backend no longer serves frontend HTML or static files. Unmatched routes return `404 { error: "Not found" }`.

### 5.2 Two-Server Wiring (Dev, Preview & Split-Origin Production)
- **Local dev & preview**:
  - `backend` listens on `HOST || "127.0.0.1"`, `PORT || 3220`.
  - `frontend` (Vite) listens on `127.0.0.1:5173` (or test port) and proxies `/api` to `process.env.API_PROXY_TARGET || "http://127.0.0.1:3220"` in both `server.proxy` and `preview.proxy`.
  - Proxy preserves `Host` (`changeOrigin: false`) and disables buffering for SSE (`/api/staff/events`).
  - `scripts/dev.mjs` starts backend first, waits for `GET /api/health`, then starts Vite frontend, forwarding output with `[backend]` / `[frontend]` prefixes and terminating both cleanly on `SIGINT`/`SIGTERM` or if either child exits.
  - Root scripts:
    - `npm run dev` -> `node scripts/dev.mjs` (cloud Supabase backend + Vite frontend)
    - `npm run preview` -> `node scripts/dev.mjs --local` (local PGlite backend + Vite frontend)
    - `npm run build` -> `npm run build -w frontend`
    - `npm run dev:backend`, `npm run preview:backend`, `npm run dev:frontend`, `npm run start:backend`
    - `npm test` -> builds frontend (`frontend/dist`) and runs `node tests/restaurant.test.js`
    - `npm run format` -> runs Prettier across `backend/`, `frontend/src/`, `frontend/index.html`, `scripts/`, `tests/`
- **Production (same-origin `/api` proxy or same-site subdomains)**:
  - **Recommended topology A (same-origin `/api` proxy):** Frontend static host / reverse proxy serves `frontend/dist` and proxies `/api/*` to `backend`. `VITE_API_URL` stays empty; cookies remain strictly first-party (`SameSite=Lax`, `Secure` when `HTTPS=1`).
  - **Recommended topology B (same-site subdomains, e.g., `app.example.com` + `api.example.com`):** Frontend sets `VITE_API_URL=https://api.example.com`; backend sets `FRONTEND_ORIGIN=https://app.example.com` and `HTTPS=1`. Because both origins share a registrable site, `SameSite=Lax; Secure` cookies work reliably across all browsers including iOS Safari and Firefox.
  - `frontend/src/api/client.js` exposes `apiUrl(path)` (`${API_BASE}/api/${path}`), passes `credentials: "include"` on `fetch`, and `{ withCredentials: true }` on `EventSource` when `API_BASE` is set. All image/PDF/QR tags (`DishPhoto`, `ReportsTab`, `TableQrTab`) resolve via `apiUrl(...)`.
  - CORS middleware checks `req.headers.origin` against `FRONTEND_ORIGIN` (optional comma-separated list), responds with `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, `Vary: Origin`, and handles `OPTIONS` with `204` before CSRF checks.
  - Cookie helper keeps `httpOnly: true, sameSite: "lax", secure: process.env.HTTPS === "1"` everywhere (no third-party `SameSite=None` breakage on iOS Safari). `README.md` documents the same-origin proxy / same-site subdomain requirement clearly.
  - `GET /api/staff/qr/:n` computes table URL base from `(process.env.BASE_URL || firstFrontendOrigin || (req.protocol + "://" + req.get("host"))).replace(/\/$/, "") + "/t/" + n`.

### 5.2.1 Supabase Connection (`@supabase/supabase-js`) & Unified SQL RPC Layer
- **Cloud mode (`LOCAL_POSTGRES !== "1"`):** Backend reads `SUPABASE_URL` (valid HTTP(S) URL) and `SUPABASE_SECRET_KEY` (Supabase secret / service-role key) and creates a stateless `@supabase/supabase-js` client (`{ auth: { persistSession: false, autoRefreshToken: false } }`). No `pg` driver, no pooler URI, no `SUPABASE_CA_FILE`.
- **Local preview & test mode (`LOCAL_POSTGRES === "1"`):** Uses `@electric-sql/pglite` (`memory://` in test, `backend/data/local-postgres` in preview) and executes `backend/supabase/schema.sql` on startup.
- **Shared SQL RPCs in `backend/supabase/schema.sql`:**
  - Tables remain in `kesari_private` (`visits`, `settings`, `photos`) with `RLS` enabled and `REVOKE ALL FROM public` (zero manual "Exposed schemas" config required in Supabase Dashboard, and full compatibility with existing `local-postgres/` data).
  - Eight `SECURITY DEFINER SET search_path = kesari_private, pg_catalog` functions live in `public`:
    - `kesari_init(p_first_month text, p_default_menu jsonb) returns text`
    - `kesari_list_visits() returns table(id integer, data jsonb, revision integer)`
    - `kesari_active_visit(p_table text) returns table(id integer, data jsonb, revision integer)`
    - `kesari_save_visit(p_id integer, p_data jsonb, p_revision integer, p_menu_revision integer) returns table(id integer, revision integer)` (handles insert with `23505` unique violation on `one_open_visit`, and optimistic-locked update checking both `revision` and `menu_revision`)
    - `kesari_get_menu() returns table(menu jsonb, revision integer)`
    - `kesari_update_menu(p_menu jsonb, p_revision integer) returns table(menu jsonb, revision integer)`
    - `kesari_store_photo(p_id text, p_base64 text) returns text` (decodes base64 to `bytea`)
    - `kesari_get_photo(p_id text) returns text` (encodes `bytea` to base64)
  - All functions execute `REVOKE ALL ON FUNCTION ... FROM PUBLIC` and (when Supabase roles exist via `DO $$ ... pg_roles ... $$`) revoke from `anon`/`authenticated` and grant `EXECUTE` exclusively to `service_role`.
  - `backend/server/db/client.js` exposes a single `callRpc(name, params)` interface implemented by both `supabase.rpc(name, params)` and `pglite.query("select * from public.<name>(...)")`, so local E2E tests exercise the exact same SQL functions used in Supabase production.

### 5.3 Path Resolution & Data Migration
- `backend/server/lib/paths.js` resolves all paths relative to `backend/` via `__dirname`:
  - `ENV_FILE`: `path.join(BACKEND_ROOT, ".env")`
  - `SCHEMA_FILE`: `path.join(BACKEND_ROOT, "supabase/schema.sql")`
  - `DATA_DIR`: `process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(BACKEND_ROOT, "data")`
  - `LOCAL_PG_DIR`: `path.join(DATA_DIR, "local-postgres")`
  - `REPORTS_DIR`: `path.join(DATA_DIR, isLocal ? "local-reports" : "supabase-reports")`
- Migration during restructure:
  - Move existing root `.env` -> `backend/.env` (preserving existing `ADMIN_PASSWORD` and `STAFF_PASSWORD` values; replacing empty `SUPABASE_DB_URL`/`SUPABASE_CA_FILE` lines with `SUPABASE_URL`/`SUPABASE_SECRET_KEY`).
  - Move existing root `local-postgres/` -> `backend/data/local-postgres/`, `local-reports/` -> `backend/data/local-reports/`, `supabase-reports/` -> `backend/data/supabase-reports/`.
  - Move `supabase/schema.sql` -> `backend/supabase/schema.sql` and remove empty root `supabase/`.
  - Remove stale `admin.key` and `staff.key` entries from `.gitignore` (files already removed).

### 5.3.1 Frontend Security Headers & CSP *(Builder-check call)*
- Express only serves `/api/*` responses (with `X-Content-Type-Options: nosniff`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, and `Cache-Control: no-store` except immutable `/api/photos/:id`).
- For the frontend HTML document, `frontend/vite.config.js` configures HTTP security headers on `preview.headers`:
  - `Content-Security-Policy: default-src 'self'; frame-ancestors 'none'; base-uri 'none'` (dynamically extending `connect-src` and `img-src` with the `VITE_API_URL` origin when configured).
  - `X-Content-Type-Options: nosniff`.
- Vite `server.headers` stays compatible with React Fast Refresh / HMR (`ws:` + inline preamble) in local dev, with no `<meta>` CSP tag baked into `index.html` (avoiding HMR breakage and header conflicts with reverse proxies).
- `README.md` documents the equivalent HTTP security headers to set on any production static host / reverse proxy, and `tests/restaurant.test.js` asserts the CSP header on the Vite preview response.

### 5.4 Behavior-Preserving Structural Fixes Included
1. **Visit revision cache update**: `backend/server/db/visits.js` calls `versions.set(v, result.rows[0].revision)` after successful `UPDATE`, preventing false `409` errors on sequential saves of the same visit object.
2. **Safe cookie parsing**: `backend/server/middleware/cookies.js` splits on first `=`, ignores empty segments, and safely decodes URI components without throwing on malformed cookies.
3. **Validation before DB query**: `backend/server/routes/staff.js` validates `table` integer/range before calling `active(table)`.
4. **Auth hardening & memory hygiene**:
   - Constant-time password comparison via `crypto.timingSafeEqual` on SHA-256 digests in `backend/server/lib/access.js`.
   - Separate staff/admin session Maps managed through a shared session helper with periodic expired-entry pruning (`unref()` timer) for both sessions and rate-limit buckets.
   - `clearCookie` uses matching cookie flags (`httpOnly`, `sameSite`, `secure`).
   - Optional `TRUST_PROXY` env var (`"1"` / number / Express trust proxy value) configures `app.set("trust proxy", ...)`.
5. **Graceful shutdown & clearer DB startup errors**: `backend/server/index.js` closes the HTTP server, active SSE responses, report archive timer, and local PGlite instance on `SIGINT`/`SIGTERM`, and logs actionable startup error messages without leaking credentials.
6. **PDF report fixes**: `backend/server/reports/archive.js` fetches `all()` once per archive run instead of once per month; `backend/server/reports/report.js` prevents orphaned header rows when `y` is near the bottom of a page before the visit list starts.
7. **Frontend cleanup**:
   - Invalid `/t/:n` (non-integer, `< 1`, or `> cfg.tables`) renders an explicit "Table not found" screen instead of infinite `"Loading…"` polling.
   - `ReceptionAlerts.jsx` preserves `cfg.name + " · Reception"` as the default document title.
   - Remove dead `!v.approved` branches in `Reception`, dead `"idle"` status check in `App.jsx`, and duplicate `money()` helper in `DishOptions.jsx`.
   - Keep `ReceptionAlerts` audio re-ringing reliable even when SSE is live.

### 5.5 Verification Plan (E2E Test Adaptation)
- `tests/restaurant.test.js` runs `npm run build` (via `pretest`), then spawns:
  1. `backend/server/index.js` on port `3297` with `LOCAL_POSTGRES=1`, `NODE_ENV=test`, `DATA_DIR=<tempDir>`, `TEST_MONTH=<previous>`, `BASE_URL=http://127.0.0.1:4197`.
  2. Frontend `vite preview --host 127.0.0.1 --port 4197 --strictPort` with `API_PROXY_TARGET=http://127.0.0.1:3297`.
- Browser pages (`a`, `g`, `b`, `owner`) visit `http://127.0.0.1:4197` (exercising the real built Vite app + proxy for REST, SSE, cookies, image uploads, QR codes, and PDF download).
- The IP-lock test sends a direct request from `127.0.0.2` to `http://127.0.0.1:3297/api/guest/help` to verify `403`.
- All existing assertions remain intact (SSE live updates, Web Audio alerts, IP-lock `403`, menu revision `409`, dish photo upload/display, sizes/discounts/coffee choices, payment methods, PDF text & canvas rendering, archived previous-month PDF in `<tempDir>/local-reports/`), plus new assertions for invalid `/t/999` handling and `GET /api/health`.

## 6. Left to the Builder
- Exact CSS file boundaries and class ordering inside `frontend/src/styles/` (as long as visual output and responsive/print rules remain identical).
- Internal helper decomposition inside `scripts/dev.mjs` and route handlers.
- Exact Prettier formatting pass and final lockfile regeneration via `npm install`.
