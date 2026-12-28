# Kesari Frontend / Backend Restructure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganize Kesari into a clean npm-workspaces monorepo with standalone Vite `frontend/` (`:5173`) and standalone Express + `@supabase/supabase-js` / `PGlite` `backend/` (`:3220`), unified launcher `scripts/dev.mjs`, modular source layout, behavior-preserving bug fixes, and full unit + Playwright E2E test verification.

**Architecture:** Root `package.json` coordinates `frontend` and `backend` workspaces plus E2E/format tooling. `backend/` owns `.env`, `config/restaurant.js`, `supabase/schema.sql`, `data/`, and an API-only Express server under `/api/*` where both `@supabase/supabase-js` (cloud) and `PGlite` (local preview/tests) call the same `SECURITY DEFINER` Postgres RPC functions (`public.kesari_*`) over locked `kesari_private` tables. `frontend/` is a standalone Vite + React 19 app with `/api` dev/preview proxying, strict preview CSP headers, modular CSS, and `VITE_API_URL` support for same-site subdomain deployments.

**Tech Stack:** Node.js 24, npm workspaces, Express 5 (CommonJS), `@supabase/supabase-js`, `@electric-sql/pglite`, `pdfkit`, `qrcode`, React 19, Vite + `@vitejs/plugin-react` (ESM), `node:test`, `playwright-core`, `pdfjs-dist`, `@napi-rs/canvas`, Prettier.

**Spec:** `docs/superpowers/specs/2026-12-28-frontend-backend-restructure-design.md`

**Note on Git:** This workspace does not currently have a `.git` repository initialized, so tasks end with runnable test/build verification steps rather than `git commit` commands.

## Global Constraints

- Node.js 24 (`v24.x`) on Windows PowerShell.
- Zero user-facing functionality or visual changes across `/`, `/t/:n`, `/reception`, and `/admin`.
- Keep existing `kesari_private` tables (`visits`, `settings`, `photos`) and positional menu JSON tuple format intact — zero data migration for existing `local-postgres/` or Supabase tables.
- Preserve existing `ADMIN_PASSWORD` and `STAFF_PASSWORD` values when migrating root `.env` to `backend/.env`; never print secrets to stdout/logs.
- Preserve existing `local-postgres/` data when moving into `backend/data/local-postgres/`.
- Keep `backend/` CommonJS (`"type": "commonjs"`) and `frontend/` ESM (`"type": "module"`).
- Keep printed table QR paths at `/t/:n` (frontend origin via `BASE_URL || firstFrontendOrigin || req origin`).
- Keep `HttpOnly` + `SameSite=Lax` (`Secure` when `HTTPS=1`) cookies; never break iOS Safari with third-party cookie assumptions.
- All backend paths must resolve via `__dirname` (`backend/server/lib/paths.js`), never `process.cwd()`.

## Review Focus

1. **Cookies containing `=` or invalid percent-encoding:** A request with `Cookie: other=a=b==; bad=%ZZ; staff=<token>` must parse `req.cookies.staff` intact without truncating values at `=` or throwing a `500` URIError (pinned in Task 4).
2. **Double `save(v)` on the same visit object:** Saving a visit twice in one request (e.g., legacy `ownerIp` backfill followed by `help` or `order`) must update the `WeakMap` revision cache and succeed instead of throwing a false `409` (pinned in Task 2).
3. **CORS `OPTIONS` preflight vs CSRF guard & disallowed origins:** `OPTIONS /api/guest/order` with an allowed `FRONTEND_ORIGIN` must return `204` with `Access-Control-Allow-Credentials: true` without failing the `X-Kesari: 1` POST check, while an unlisted `Origin` must receive no `Access-Control-Allow-Origin` header (pinned in Task 4).
4. **Multi-page PDF report orphaned header row:** When the daily summary ends near `y = 760` right before the visit table header prints, `report.js` must break to a new page *before* drawing the column headers so no empty header row is left at the bottom of a page (pinned in Task 3).
5. **Invalid `/t/:n` routes (`/t/abc`, `/t/0`, `/t/999`):** Opening an out-of-range or non-numeric table URL must display a static `"Table not found"` screen and issue zero `/api/guest/state` polls instead of staying stuck on `"Loading…"` (pinned in Task 5 & Task 6).

---

### Task 1: Workspace Packages, Dependency Install & Data/Config Migration

**Files:**
- Create: `backend/package.json`
- Create: `backend/.env` (migrated from root `.env`, preserving `ADMIN_PASSWORD` & `STAFF_PASSWORD`)
- Create: `backend/.env.example`
- Create: `frontend/package.json`
- Create: `frontend/.env.example`
- Move: `supabase/schema.sql` -> `backend/supabase/schema.sql`
- Move: `backend/src/config/restaurant.js` -> `backend/config/restaurant.js`
- Move: `local-postgres/` -> `backend/data/local-postgres/`
- Move: `local-reports/` -> `backend/data/local-reports/`
- Move: `supabase-reports/` -> `backend/data/supabase-reports/`
- Delete: root `.env`, root `.env.example`, root `supabase/`
- Modify: `package.json`, `.gitignore`

**Interfaces:**
- Produces:
  - Root `package.json` with `"workspaces": ["frontend", "backend"]` and scripts: `dev`, `preview`, `dev:backend`, `preview:backend`, `dev:frontend`, `build`, `build:frontend`, `start:backend`, `test`, `pretest`, `test:unit`, `format`.
  - `backend/package.json` (`"name": "kesari-backend"`, `"type": "commonjs"`, deps: `@electric-sql/pglite`, `@supabase/supabase-js`, `express`, `pdfkit`, `qrcode`; scripts: `start`, `preview`).
  - `frontend/package.json` (`"name": "kesari-frontend"`, `"type": "module"`, deps: `react`, `react-dom`; devDeps: `@vitejs/plugin-react`, `vite`; scripts: `dev`, `build`, `preview`).
  - `backend/config/restaurant.js` exporting `{ name, tables, area, address, phone, hours, menu }`.

- [ ] **Step 1: Move backend data, schema, and restaurant config into `backend/`**

Move `supabase/schema.sql` -> `backend/supabase/schema.sql` (remove empty `supabase/`), copy `backend/src/config/restaurant.js` -> `backend/config/restaurant.js`, and move `local-postgres/`, `local-reports/`, `supabase-reports/` into `backend/data/`.

- [ ] **Step 2: Migrate `.env` -> `backend/.env` and write `.env.example` files**

Migrate root `.env` into `backend/.env` programmatically (preserving `ADMIN_PASSWORD` and `STAFF_PASSWORD` verbatim, replacing empty `SUPABASE_DB_URL` / `SUPABASE_CA_FILE` lines with `SUPABASE_URL=` / `SUPABASE_SECRET_KEY=`), then delete root `.env` and `.env.example`.

Create `backend/.env.example` documenting: `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `STAFF_PASSWORD`, `PORT` (`3220`), `HOST` (`127.0.0.1`), `FRONTEND_ORIGIN`, `BASE_URL`, `HTTPS` (`0`), `TRUST_PROXY`, `DATA_DIR`.

Create `frontend/.env.example` documenting `VITE_API_URL=` and `API_PROXY_TARGET=http://127.0.0.1:3220`.

- [ ] **Step 3: Create `backend/package.json`, `frontend/package.json`, update root `package.json` and `.gitignore`**

Configure root `package.json` with `"workspaces": ["frontend", "backend"]`, root `devDependencies` (`@napi-rs/canvas`, `pdfjs-dist`, `playwright-core`, `prettier`), and scripts:
- `"dev": "node scripts/dev.mjs"`
- `"preview": "node scripts/dev.mjs --local"`
- `"dev:backend": "npm run start -w backend"`
- `"preview:backend": "npm run preview -w backend"`
- `"dev:frontend": "npm run dev -w frontend"`
- `"build": "npm run build -w frontend"`
- `"build:frontend": "npm run build -w frontend"`
- `"start:backend": "npm run start -w backend"`
- `"pretest": "npm run build"`
- `"test:unit": "node --test tests/backend-*.test.js"`
- `"test": "node --test tests/backend-*.test.js && node tests/restaurant.test.js"` (PowerShell-safe via `node` or npm cross-platform script runner: use `"test": "npm run test:unit && node tests/restaurant.test.js"` — note npm executes package scripts via `cmd.exe` on Windows where `&&` is native).
- `"format": "prettier --write backend/config backend/server frontend/src frontend/index.html frontend/vite.config.js scripts tests"`

Update `.gitignore` for `node_modules/`, `backend/.env`, `backend/.env.*`, `!backend/.env.example`, `frontend/.env`, `frontend/.env.*`, `!frontend/.env.example`, `backend/data/`, `frontend/dist/`, and remove stale `admin.key`, `staff.key`, `*.crt`, `frontend/public/app.js`, root `local-postgres/`, `local-reports/`, `supabase-reports/`.

- [ ] **Step 4: Install workspace dependencies and verify resolution**

Run: `npm install` (with network access if needed for `vite`, `@vitejs/plugin-react`, `@supabase/supabase-js`)
Then verify:
Run: `node -e "require('@supabase/supabase-js'); require('express'); require('vite/package.json'); console.log('workspaces-ok')"`
Expected: `workspaces-ok` with exit code 0, and `Test-Path backend/.env`, `Test-Path backend/data/local-postgres`, `Test-Path backend/supabase/schema.sql` all `True`, while root `.env`, `supabase/`, `local-postgres/` no longer exist.

---

### Task 2: Backend Schema RPCs, Paths & Unified Database Layer

**Files:**
- Modify: `backend/supabase/schema.sql`
- Create: `backend/server/lib/paths.js`
- Create: `backend/server/db/client.js`
- Create: `backend/server/db/visits.js`
- Create: `backend/server/db/menu.js`
- Create: `backend/server/db/photos.js`
- Test: `tests/backend-db.test.js`

**Interfaces:**
- Consumes: `backend/config/restaurant.js` (`menu`), `backend/supabase/schema.sql`.
- Produces:
  - `backend/server/lib/paths.js`: exports `{ BACKEND_ROOT, ENV_FILE, SCHEMA_FILE, getDataDir(), getLocalPgDir(), getReportsDir() }`.
  - `backend/server/db/client.js`: exports `{ init(month, options?), callRpc(name, params?), close() }` (where `options?.supabaseClient` allows injecting a mock client for unit tests).
  - `backend/server/db/visits.js`: exports `{ all(), active(table), save(visit, menuRevision?) }`.
  - `backend/server/db/menu.js`: exports `{ getMenu(), updateMenu(menu, revision) }`.
  - `backend/server/db/photos.js`: exports `{ storePhoto(jpegBuffer), getPhoto(id) }`.

- [ ] **Step 1: Write failing unit tests in `tests/backend-db.test.js`**

Write `node:test` tests covering:
```js
// 1. init(month) returns firstMonth and seeds restaurant.menu into settings
// 2. Review Focus #2: double save(v) on the same visit object updates WeakMap revision
//    and succeeds (first save adds ownerIp, second save appends order)
// 3. Concurrent stale visit object triggers 409 Conflict
// 4. save(v, wrongMenuRevision) triggers 409 Conflict
// 5. Inserting two open visits for the same table triggers 23505 -> 409 Conflict
// 6. updateMenu(items, rev) increments revision; stale revision triggers 409 Conflict
// 7. storePhoto(buf) returns 64-char sha256 hex; getPhoto(id) returns identical Buffer
// 8. Supabase client adapter calls supabase.rpc(name, params) with exact RPC names
//    and translates error.code === "23505" into 409 Conflict
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/backend-db.test.js`
Expected: FAIL (`Cannot find module '../backend/server/db/client'`).

- [ ] **Step 3: Add `public.kesari_*` `SECURITY DEFINER` RPCs to `backend/supabase/schema.sql`**

Preserve all existing `kesari_private` tables, `one_open_visit` partial unique index, RLS, and `revoke all ... from public`. Append 8 `create or replace function public.kesari_*` functions with `language plpgsql` / `sql`, `security definer set search_path = kesari_private, pg_catalog`:
- `kesari_init(p_first_month text, p_default_menu jsonb) returns text`
- `kesari_list_visits() returns table(id integer, data jsonb, revision integer)`
- `kesari_active_visit(p_table text) returns table(id integer, data jsonb, revision integer)`
- `kesari_save_visit(p_id integer, p_data jsonb, p_revision integer, p_menu_revision integer) returns table(id integer, revision integer)`
- `kesari_get_menu() returns table(menu jsonb, revision integer)`
- `kesari_update_menu(p_menu jsonb, p_revision integer) returns table(menu jsonb, revision integer)`
- `kesari_store_photo(p_id text, p_base64 text) returns text`
- `kesari_get_photo(p_id text) returns text`

Revoke `EXECUTE` on all 8 functions from `public`, and in a `do $$ ... end $$;` block check `pg_roles` to revoke from `anon`/`authenticated` and `grant execute ... to service_role` when those roles exist (safe on both Supabase and PGlite).

- [ ] **Step 4: Implement `backend/server/lib/paths.js` and `backend/server/db/{client,visits,menu,photos}.js`**

- `paths.js`: compute `BACKEND_ROOT = path.resolve(__dirname, "../..")`, `ENV_FILE = path.join(BACKEND_ROOT, ".env")`, `SCHEMA_FILE = path.join(BACKEND_ROOT, "supabase/schema.sql")`; dynamic getters `getDataDir()` (`process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(BACKEND_ROOT, "data")`), `getLocalPgDir()`, and `getReportsDir()` (`local-reports` when `LOCAL_POSTGRES === "1"`, else `supabase-reports`).
- `client.js`: map each RPC name to its ordered parameter list for `PGlite` (`select * from public.<name>($1, ...)`) and named object for `supabase.rpc(name, params)`. Validate `SUPABASE_URL` (`http:`/`https:`) and `SUPABASE_SECRET_KEY` in cloud mode; create stateless `@supabase/supabase-js` client (`auth: { persistSession: false, autoRefreshToken: false }`). Support `close()` to close `PGlite` cleanly.
- `visits.js`: maintain `WeakMap` `versions`; on `save(v, menuRevision = null)`, call `kesari_save_visit`, map `e.code === "23505"` or empty result to `409 "Visit changed. Refresh and try again."`, and set `v.id = row.id` + `versions.set(v, row.revision)`.
- `menu.js`: `getMenu()` calls `kesari_get_menu`; `updateMenu(menu, revision)` calls `kesari_update_menu` and throws `409 "Another admin changed the menu. Reload before editing."` when no row returned.
- `photos.js`: `storePhoto(jpeg)` computes SHA-256 hex, encodes `jpeg.toString("base64")`, calls `kesari_store_photo`; `getPhoto(id)` calls `kesari_get_photo` and returns `Buffer.from(base64, "base64")` or `undefined`.

- [ ] **Step 5: Run unit tests to verify they pass**

Run: `node --test tests/backend-db.test.js`
Expected: All tests PASS.

---

### Task 3: Backend Core Services & PDF Reporting

**Files:**
- Create: `backend/server/lib/access.js`
- Create: `backend/server/lib/visits.js`
- Create: `backend/server/lib/menu.js`
- Create: `backend/server/lib/requests.js`
- Create: `backend/server/lib/receptionEvents.js`
- Create: `backend/server/reports/report.js`
- Create: `backend/server/reports/archive.js`
- Test: `tests/backend-reports.test.js`

**Interfaces:**
- Consumes: `backend/config/restaurant.js`, `backend/server/lib/paths.js`, `backend/server/db/{visits,menu}.js`.
- Produces:
  - `backend/server/lib/access.js`: `{ token(), check(ok, msg?, status?), verifyPassword(input, expected), limit(key, maxPerMinute), cookieOptions(), createSessionStore(), staffPassword, adminPassword, staffSessions, adminSessions, stopCleanup() }`.
  - `backend/server/lib/visits.js`: `{ now(), clean(visit) }`.
  - `backend/server/lib/menu.js`: `{ validateDetails(details?), publicMenu() }`.
  - `backend/server/lib/requests.js`: `{ requestSeat(req, res, table), waiting(), decide(table, id, approve, existing) }`.
  - `backend/server/lib/receptionEvents.js`: `{ subscribe(req, res), changed(), closeAll() }`.
  - `backend/server/reports/report.js`: default async function `(month, visits, outStream) => Promise<void>`.
  - `backend/server/reports/archive.js`: `{ schedule(firstMonth) => stopFn, download(req, res) }`.

- [ ] **Step 1: Write failing unit tests in `tests/backend-reports.test.js`**

```js
// 1. Review Focus #4: generate a PDF for a month containing 35 closed visits spread across
//    enough distinct days so the daily summary ends right near y = 760, then parse every
//    PDF page with pdfjs-dist and verify:
//    - Page 1 does NOT end with an orphaned "Bill / visit" header row with zero visits below it
//    - All 35 bills appear across pages and summary totals match exact Cash/UPI/Other/Unpaid sums
// 2. access.verifyPassword returns true on exact match and false on mismatch/different length
// 3. access.limit enforces max attempts per minute and throws 429 on excess
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/backend-reports.test.js`
Expected: FAIL (`Cannot find module '../backend/server/reports/report'`).

- [ ] **Step 3: Implement `backend/server/lib/{access,visits,menu,requests,receptionEvents}.js`**

- `access.js`: read `STAFF_PASSWORD` (min 12 chars) and `ADMIN_PASSWORD` (min 12 chars, distinct from `STAFF_PASSWORD`). Implement `verifyPassword(a, b)` comparing `crypto.createHash("sha256").update(String(a)).digest()` and expected digest with `crypto.timingSafeEqual`. Implement `createSessionStore()` (`create`, `isValid`, `delete`, `prune`) and `limit(key, max)` with periodic pruning timer (`setInterval(...).unref()`, cleared by `stopCleanup()`). `cookieOptions()` returns `{ httpOnly: true, sameSite: "lax", secure: process.env.HTTPS === "1" }`.
- `visits.js`, `menu.js`, `requests.js`, `receptionEvents.js`: port existing behavior cleanly, adding `closeAll()` to `receptionEvents.js` (clears heartbeat timers and ends all active SSE responses).

- [ ] **Step 4: Implement `backend/server/reports/{report,archive}.js`**

- `report.js`: before calling initial `labels()` for the visit table, check `if (y > 749)` (ensuring space for both the header row AND at least one data row) -> `doc.addPage(); heading();` so no orphaned table header can ever appear at the bottom of a page.
- `archive.js`: ensure `reportsDir` (`getReportsDir()`) exists on demand; fetch `all()` once per `archive(firstMonth)` pass when at least one past month is unarchived; write atomically via `.tmp` + rename; `schedule(firstMonth)` returns a `stop()` function that clears the pending `setTimeout`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `node --test tests/backend-reports.test.js`
Expected: All tests PASS.

---

### Task 4: Backend Middleware, `/api/*` Routes, Entrypoints & Legacy Cleanup

**Files:**
- Create: `backend/server/middleware/cors.js`
- Create: `backend/server/middleware/security.js`
- Create: `backend/server/middleware/cookies.js`
- Create: `backend/server/middleware/auth.js`
- Create: `backend/server/middleware/errorHandler.js`
- Create: `backend/server/routes/public.js`
- Create: `backend/server/routes/guest.js`
- Create: `backend/server/routes/staff.js`
- Create: `backend/server/routes/admin.js`
- Create: `backend/server/app.js`
- Create: `backend/server/index.js`
- Create: `backend/server/preview.js`
- Delete: `backend/src/` (all legacy files replaced by `backend/config/` and `backend/server/`)
- Test: `tests/backend-http.test.js`

**Interfaces:**
- Consumes: `backend/config/restaurant.js`, `backend/server/lib/*`, `backend/server/db/*`, `backend/server/reports/archive.js`.
- Produces:
  - `backend/server/app.js`: exports Express `app` mounted with all `/api/*` routes and `404` JSON fallback.
  - `backend/server/index.js`: standalone backend server entrypoint printing `"Ready"` on stdout once listening.
  - `backend/server/preview.js`: sets `LOCAL_POSTGRES = "1"` and requires `./index`.

- [ ] **Step 1: Write failing unit & HTTP tests in `tests/backend-http.test.js`**

Test against `app` (bound to ephemeral `127.0.0.1:0` with in-memory PGlite):
```js
// 1. Review Focus #1: parseCookies handles values containing '=', trims whitespace,
//    ignores blank segments, and does not throw on invalid '%ZZ' percent-encoding
// 2. Review Focus #3: OPTIONS /api/guest/order with Origin matching FRONTEND_ORIGIN
//    returns 204 + Access-Control-Allow-Credentials: true (bypasses X-Kesari CSRF check);
//    request with disallowed Origin gets no Access-Control-Allow-Origin header
// 3. GET /api/health returns 200 { ok: true } with X-Content-Type-Options: nosniff
// 4. POST /api/login enforces timingSafeEqual check and returns 429 on 11th attempt
// 5. POST /api/staff/approve with non-integer table returns 403 before querying DB
// 6. GET /api/photos/:id sets Cache-Control: public, max-age=31536000, immutable
// 7. Unmatched route returns 404 { error: "Not found" }
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/backend-http.test.js`
Expected: FAIL (`Cannot find module '../backend/server/middleware/cookies'`).

- [ ] **Step 3: Implement `backend/server/middleware/*`, `backend/server/routes/*`, `backend/server/app.js`, `index.js`, and `preview.js`**

- `cookies.js`: export `parseCookies(header)` and Express middleware setting `req.cookies`. Split each `;`-delimited part on `indexOf("=")`, decode value in a `try { decodeURIComponent(...) } catch { raw }` block.
- `cors.js`: read `process.env.FRONTEND_ORIGIN` (comma-separated trimmed origins, stripping trailing `/`). If `req.headers.origin` is in the allowlist, set `Access-Control-Allow-Origin`, `Access-Control-Allow-Credentials: true`, `Access-Control-Allow-Headers: Content-Type, X-Kesari`, `Access-Control-Allow-Methods: GET, POST, OPTIONS`, `Vary: Origin`. Handle `OPTIONS` with `204` immediately (before CSRF middleware).
- `security.js`: set `Cache-Control: no-store`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`. For `POST`, enforce `req.get("X-Kesari") === "1" && req.is("json")`.
- `auth.js`: export `requireStaff` (`401 "Sign in required"`) and `requireAdmin` (`401 "Admin sign in required"`).
- `errorHandler.js`: log unexpected errors (`!err.status`), respond JSON `{ error }` with `err.status || 500`.
- `routes/public.js`: `GET /health`, `GET /config`, `GET /photos/:id` (sets `Cache-Control: public, max-age=31536000, immutable` and `image/jpeg`).
- `routes/guest.js`: `POST /guest/:action` (same rules, using updated `db/visits.js`, `lib/menu.js`, `lib/requests.js`, `lib/receptionEvents.js`).
- `routes/staff.js`: `POST /login`, `use("/staff", requireStaff)`, `GET /staff/events`, `GET /staff/data`, `POST /staff/:action` (validating `table` BEFORE calling `active(table)`; `clearCookie("staff", cookieOptions())`), `GET /staff/pdf/:m`, `GET /staff/qr/:n` (URL base = `BASE_URL || firstFrontendOrigin || (req.protocol + "://" + req.get("host"))`, stripped of trailing `/`).
- `routes/admin.js`: `POST /manage/login`, `use("/manage", requireAdmin)`, `POST /manage/logout` (`clearCookie("manager", cookieOptions())`), `GET /manage/menu`, `POST /manage/menu`, `POST /manage/photo`.
- `app.js`: configure optional `TRUST_PROXY` (`app.set("trust proxy", ...)` when set), apply `cors`, `security`, `cookies`, `express.json({ limit: "1mb" })`, mount all routers under `/api`, return `404 { error: "Not found" }` for unmatched routes, attach `errorHandler`.
- `index.js`: load `ENV_FILE` via `process.loadEnvFile(ENV_FILE)` when `fs.existsSync(ENV_FILE) && process.env.NODE_ENV !== "test"`; start listening on `PORT || 3220`, `HOST || "127.0.0.1"`, print `"Ready"`; register `SIGINT` & `SIGTERM` graceful shutdown (stop archive timer, stop access cleanup timer, close SSE connections, close HTTP server, close DB). Log clear startup error messages (`e.code || e.message`) without printing secrets.
- `preview.js`: `process.env.LOCAL_POSTGRES = "1"; require("./index");`.

- [ ] **Step 4: Run all backend unit tests and remove legacy `backend/src/`**

Run: `node --test tests/backend-db.test.js tests/backend-reports.test.js tests/backend-http.test.js`
Expected: All tests PASS.
Then delete the obsolete `backend/src/` directory and re-run `npm run test:unit` to confirm zero remaining imports from `backend/src/`.

---

### Task 5: Standalone Vite Frontend & Modular Components/Styles

**Files:**
- Create: `frontend/index.html`
- Create: `frontend/vite.config.js`
- Create: `frontend/src/main.jsx`
- Create: `frontend/src/App.jsx`
- Create: `frontend/src/api/client.js`
- Create: `frontend/src/utils/format.js`
- Create: `frontend/src/styles/base.css`
- Create: `frontend/src/styles/layout.css`
- Create: `frontend/src/styles/menu.css`
- Create: `frontend/src/styles/floor-map.css`
- Create: `frontend/src/styles/admin.css`
- Create: `frontend/src/components/common/{Brand,Dialog,Tabs}.jsx`
- Create: `frontend/src/components/menu/{Menu,Bill,DishOptions,DishPhoto}.jsx`
- Create: `frontend/src/components/reception/{ReceptionAlerts,FloorMap,LiveOrders,VisitModal,HistoryTab,ReportsTab,TableQrTab}.jsx`
- Create: `frontend/src/components/admin/DishEditorModal.jsx`
- Create: `frontend/src/pages/{HomePage,GuestPage,ReceptionPage,AdminPage}.jsx`
- Delete: `frontend/public/index.html`, `frontend/public/style.css`, `frontend/public/app.js`, old flat `frontend/src/components/{shared,DishOptions,DishPhoto,ReceptionAlerts}.jsx`, old `frontend/src/pages/{Home,Guest,Reception,Admin}.jsx`

**Interfaces:**
- Consumes: Backend `/api/*` endpoints from Task 3 (`config`, `photos/:id`, `guest/:action`, `login`, `staff/*`, `manage/*`).
- Produces:
  - `frontend/src/api/client.js`: `{ api(path, data?), apiUrl(path), createStaffEvents() }`.
  - `frontend/src/utils/format.js`: `{ money(amount), elapsed(istTimestamp) }`.
  - `frontend/dist/` production bundle built by `npm run build -w frontend`.
  - `frontend/vite.config.js`: React plugin, `/api` proxy (target `process.env.API_PROXY_TARGET || "http://127.0.0.1:3220"`) on both `server` and `preview`, strict `Content-Security-Policy` + `X-Content-Type-Options: nosniff` on `preview.headers` (dynamically adding `VITE_API_URL` origin to `connect-src` and `img-src` if set).

- [ ] **Step 1: Create `frontend/index.html`, `frontend/vite.config.js`, `frontend/src/api/client.js`, and `frontend/src/utils/format.js`**

- `frontend/index.html`: `<main id="app">Loading…</main>` and `<script type="module" src="/src/main.jsx"></script>`.
- `frontend/vite.config.js`: configure `server` (`host: "127.0.0.1"`, `port: 5173`, `proxy: { "/api": { target, changeOrigin: false } }`) and `preview` (`host: "127.0.0.1"`, `port: 4173`, same `proxy`, plus `headers` with `X-Content-Type-Options: nosniff` and strict `Content-Security-Policy`).
- `client.js`: `API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")`; `apiUrl(path)` returns `${API_BASE}/api/${path.replace(/^\//, "")}`; `api(path, data)` fetches `apiUrl(path)` with `credentials: "include"` (and `X-Kesari: 1` + JSON headers on POST), returning `null` on `401` and throwing `Error(body.error)` on non-OK; `createStaffEvents()` returns `new EventSource(apiUrl("staff/events"), API_BASE ? { withCredentials: true } : undefined)`.
- `format.js`: single `money(n)` (`"₹" + n.toLocaleString("en-IN")`) and `elapsed(start)` helper.

- [ ] **Step 2: Split `frontend/public/style.css` into `frontend/src/styles/{base,layout,menu,floor-map,admin}.css`**

Preserve every CSS rule, breakpoint, and `@media print` rule across the 5 modular stylesheets (keeping `/dishes.png` sprite URL pointing at `frontend/public/dishes.png`).

- [ ] **Step 3: Create modular components in `frontend/src/components/{common,menu,reception,admin}/`**

- `common/`: `Brand.jsx`, `Dialog.jsx`, `Tabs.jsx`.
- `menu/`: `Menu.jsx`, `Bill.jsx`, `DishOptions.jsx` (using shared `money` from `utils/format.js`), `DishPhoto.jsx` (using `apiUrl("photos/" + photo)`).
- `reception/`: `ReceptionAlerts.jsx` (accepting `restaurantName` so default document title stays `${restaurantName} · Reception`, plus reliable audio alerting), `FloorMap.jsx` (dead `!v.approved` branches removed), `LiveOrders.jsx`, `VisitModal.jsx` (dead `!v.approved` removed), `HistoryTab.jsx`, `ReportsTab.jsx` (using `apiUrl("staff/pdf/" + month)`), `TableQrTab.jsx` (using `apiUrl("staff/qr/" + t)`).
- `admin/`: `DishEditorModal.jsx`.

- [ ] **Step 4: Create `frontend/src/pages/*`, `frontend/src/App.jsx`, and `frontend/src/main.jsx`; remove legacy frontend files**

- `App.jsx`: parse `path`, `reception = path === "/reception"`, `isTable = /^\/t\/[^/]+$/.test(path)`, `table = isTable ? Number(path.slice(3)) : null`; once `cfg` loads, validate `Number.isInteger(table) && table >= 1 && table <= cfg.tables` — if invalid (Review Focus #5), render `<section className="card"><h2>Table not found</h2>...</section>` and skip polling `/api/guest/state`. Remove dead `"idle"` status check. Keep polling + SSE `createStaffEvents()` wiring intact.
- `HomePage.jsx`, `GuestPage.jsx`, `ReceptionPage.jsx`, `AdminPage.jsx`: clean page compositions using the split components.
- `main.jsx`: import all 5 CSS files in order and render `path === "/admin" ? <AdminPage /> : <App />`.
- Delete obsolete files (`frontend/public/index.html`, `frontend/public/style.css`, `frontend/public/app.js`, legacy `shared.jsx`, legacy flat component/page files).

- [ ] **Step 5: Verify Vite production build succeeds**

Run: `npm run build`
Expected: Vite builds cleanly into `frontend/dist/` with exit code 0 and zero unresolved imports/warnings.

---

### Task 6: Unified Dev Launcher, Full E2E Suite & Documentation

**Files:**
- Create: `scripts/dev.mjs`
- Modify: `tests/restaurant.test.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `backend/server/{index,preview}.js`, `frontend/` (`vite` dev & preview servers), `backend/config/restaurant.js`, `frontend/public/feast.png`.
- Produces:
  - `scripts/dev.mjs`: runnable via `npm run dev` (cloud Supabase) or `npm run preview` (`--local` PGlite), starts backend (`:3220`), waits for `GET /api/health`, then starts Vite dev server (`:5173`), forwarding signals and terminating both children cleanly.
  - Updated `tests/restaurant.test.js` covering the full two-server Vite + Express stack.
  - Updated `README.md` reflecting the new monorepo structure, Supabase URL + Secret Key setup, dev/preview commands, and production proxy/CSP headers.

- [ ] **Step 1: Implement `scripts/dev.mjs`**

Spawn backend (`backend/server/preview.js` when `--local` flag is present, else `backend/server/index.js`), poll `http://127.0.0.1:<PORT>/api/health` (timeout 15s, aborting early if backend exits), then spawn Vite dev server (`npm run dev -w frontend`) with `API_PROXY_TARGET`. Prefix stdout/stderr with `[backend]` / `[frontend]`, and kill both child processes cleanly on `SIGINT`, `SIGTERM`, or when either exits.

- [ ] **Step 2: Update `tests/restaurant.test.js` for the two-server architecture and new assertions**

- Spawn `backend/server/index.js` on `127.0.0.1:3297` (`LOCAL_POSTGRES=1`, `NODE_ENV=test`, `DATA_DIR=cwd`, `TEST_MONTH=previous`, `BASE_URL=http://127.0.0.1:4197`).
- Spawn Vite preview (`frontend/node_modules` / hoisted `vite` bin: `vite preview --host 127.0.0.1 --port 4197 --strictPort`) with `cwd: frontend`, `API_PROXY_TARGET=http://127.0.0.1:3297`.
- Point browser pages to `http://127.0.0.1:4197`, update API calls to `/api/*`, send the `127.0.0.2` IP-lock check directly to `http://127.0.0.1:3297/api/guest/help`, and update config import to `../backend/config/restaurant`.
- Add assertions for:
  - `GET /api/health` returns `200 { ok: true }`
  - Preview HTML response includes `Content-Security-Policy` (`default-src 'self'`, `frame-ancestors 'none'`, `base-uri 'none'`) and `X-Content-Type-Options: nosniff`
  - Review Focus #5: navigating to `/t/999` and `/t/abc` displays `"Table not found"` and makes zero `/api/guest/state` requests
- Keep all existing assertions (SSE live updates, Web Audio tones, IP lock, menu revision 409, photo upload/display, sizes/discounts/coffee choices, all payment methods, PDF text + canvas rendering, archived previous-month PDF in `cwd/local-reports/<previous>.pdf`).

- [ ] **Step 3: Update `README.md`**

Document the new `frontend/` + `backend/` + `scripts/` + `tests/` structure, `backend/.env` setup (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `ADMIN_PASSWORD`, `STAFF_PASSWORD`), running `backend/supabase/schema.sql`, `npm run preview` vs `npm run dev` vs `npm test`, and production deployment requirements (same-origin `/api` proxy or same-site subdomains + frontend HTTP CSP headers).

- [ ] **Step 4: Run formatting and full verification (unit tests + build + Playwright E2E + dev launcher smoke check)**

Run:
1. `npm run format`
2. `npm test` (runs `pretest` Vite build, all `tests/backend-*.test.js` unit tests, and full Playwright E2E `tests/restaurant.test.js`)
3. Quick smoke test of `scripts/dev.mjs --local` starting both backend & frontend and responding on `:3220/api/health` + `:5173` before shutting down cleanly.

Expected: All unit tests PASS, Playwright E2E prints `Passed <tempdir>`, and `scripts/dev.mjs --local` starts and shuts down cleanly with zero orphan processes or errors.
