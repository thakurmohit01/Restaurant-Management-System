# ✺ Kesari — Restaurant Management System

A full-stack restaurant website, **QR table-ordering system**, **live reception floor console**, and **menu & tables admin panel** built with **React 19 + Vite** (`frontend/`) and **Express 5 + Supabase / PGlite** (`backend/`).

![Node.js](https://img.shields.io/badge/Node.js-24+-339933?style=flat-square&logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres%20RPC-3ECF8E?style=flat-square&logo=supabase&logoColor=white)

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Quick Start](#quick-start)
- [Connect Supabase (Cloud Mode)](#connect-supabase-cloud-mode)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [API Overview](#api-overview)
- [Security & Performance](#security--performance)
- [Production Deployment](#production-deployment)

---

## Features

### Guest Website (`/`)
- **Elevated Warm Indian Theme** — Maroon, turmeric, and cream linen palette with Phulkari dividers, Playfair Display + Poppins typography, and full mobile responsiveness.
- **Progressive Scroll Loading** — Below-the-fold sections (Signature Dishes, Menu, About, Booking, Gallery, Reviews, Visit, Footer) load one section at a time via `React.lazy` + `IntersectionObserver` with theme-matched skeleton shimmer placeholders.
- **Interactive Menu (`#menu`)** — Category tabs and Veg / Non-Veg dietary filters with FSSAI indicators.
- **Table Reservation (`#booking`)** — Validated booking form with Indian phone normalization, live time-slot filtering, guest stepper, and one-tap WhatsApp confirmation.
- **Gallery Lightbox & Deferred Map** — Keyboard-accessible photo lightbox (`Esc`, `←`, `→`) and scroll-deferred Google Maps embed.

### Table QR Dine-In Ordering (`/t/:n`)
- **Reception-Approved Sessions** — Scanning a table QR opens `/t/1`..`/t/N` and sends a live approval request to Reception; once approved, ordering stays bound to the guest's `HttpOnly` cookie and IP until closed.
- **Customizable Ordering** — Spice/sweetness selectors, portion sizes, discounts, live running bill modal, and one-tap **Request help** alerts.

### Live Reception Console (`/reception`)
- **Real-Time Floor Map (SSE)** — Visual table states (`Available`, `Approval requested`, `Dining`, `Calling for help`) synced live across staff devices.
- **Instant Order Notifications** — Ascending Web Audio chime, clickable new-order alert banners, and dynamic tab title indicators.
- **Billing, History & PDF Reports** — Mark items served, record Cash / UPI / Other settlements, browse IST-grouped visit history, and download monthly archived PDF statements.
- **Printable & Downloadable Table QRs** — Print all table QR standees or download individual print-ready `800×800` PNG QR photos (`kesari-table-<n>-qr.png`).

### Admin Panel (`/admin`)
- **Menu Management** — Add, edit, or delete dishes with portion pricing, discounts, allergy notes, custom dish photo uploads, and a category selector with **+ Add new category**.
- **Hide / Show Dishes** — Temporarily hide out-of-stock or unavailable dishes from guests without deleting them.
- **Dynamic Table Count** — Add, remove, or set table counts (`1–200`) live with automatic protection against removing occupied or pending tables.
- **Escalating Lockout Protection** — Wrong passwords lock sign-in with a live countdown (`5 wrong → 1 min`, `5 more → 10 min`).

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Modular CSS, `React.lazy` + `IntersectionObserver`, Web Audio API |
| **Backend** | Node.js 24, Express 5, `cors`, PDFKit, QRCode, Server-Sent Events (SSE) |
| **Database** | Supabase PostgreSQL (`@supabase/supabase-js` via `SECURITY DEFINER` RPCs) or local embedded PGlite |
| **Monorepo** | Root npm workspaces (`frontend/`, `backend/`) + unified dev launcher (`scripts/dev.mjs`) |

---

## Project Structure

```text
resturant-management-system/
├── package.json                      # Root workspaces & unified dev/preview/build scripts
├── scripts/
│   └── dev.mjs                       # Runs backend (:3220) & Vite frontend (:5173) together
├── frontend/
│   ├── package.json                  # React 19 + Vite workspace
│   ├── vite.config.js                # /api dev/preview proxy & strict CSP preview headers
│   ├── index.html                    # SPA shell with zero-flash cream surface
│   ├── .env.example                  # VITE_API_URL & API_PROXY_TARGET
│   ├── public/                       # Static WebP assets (feast.webp, dishes.webp)
│   └── src/
│       ├── main.jsx                  # Entry point & lazy AdminPage split
│       ├── App.jsx                   # Routing (/, /reception, /t/:n), SSE & config hydration
│       ├── api/client.js             # Fetch wrapper, CSRF header & SSE EventSource helper
│       ├── components/
│       │   ├── admin/                # DishEditorModal
│       │   ├── common/               # Brand, Dialog, LazySection, LoadingScreen, SectionSkeletons, Tabs, VegDot
│       │   ├── home/                 # Navbar, Hero, SignatureDishes, About, Booking, Gallery, Reviews, Visit, Footer
│       │   ├── menu/                 # Menu, Bill, DishOptions, DishPhoto
│       │   └── reception/            # FloorMap, LiveOrders, ReceptionAlerts, VisitModal, HistoryTab, ReportsTab, TableQrTab
│       ├── data/siteShowcase.js      # Editable brand showcase copy, reviews & gallery metadata
│       ├── hooks/                    # useLockoutTimer, useScrollReveal
│       ├── pages/                    # HomePage, GuestPage, ReceptionPage, AdminPage
│       ├── styles/                   # base, layout, home, menu, floor-map, admin, skeleton
│       └── utils/                    # bookingUtils, configStorage, format, orderAlerts
└── backend/
    ├── package.json                  # Express 5, Supabase JS, PGlite, PDFKit, QRCode
    ├── .env.example                  # Server-only secrets & Supabase config template
    ├── config/restaurant.js          # Business profile & initial seed menu
    ├── supabase/schema.sql           # Locked kesari_private schema, RLS & service_role RPCs
    ├── data/                         # Runtime local PGlite DB & archived PDF reports
    └── server/
        ├── index.js                  # Cloud API server startup, cache warm-up & graceful shutdown
        ├── preview.js                # Local PGlite preview entrypoint
        ├── app.js                    # Express app, trust proxy, middleware & /api/* mounting
        ├── db/                       # Unified RPC adapter (Supabase & PGlite) + repos (visits, menu, tables, photos)
        ├── lib/                      # access/lockout, configCache, menu, paths, receptionEvents, requests, visits
        ├── middleware/               # auth, cookies, cors, errorHandler, security
        ├── reports/                  # Monthly PDF generation & background archival
        └── routes/                   # public, guest, staff, admin
```

---

## Quick Start

### Prerequisites
- **Node.js 24+** (`node -v`)

### 1. Install dependencies
```powershell
npm.cmd install
```

### 2. Configure passwords (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` and set distinct passwords (at least 12 characters each):
```env
ADMIN_PASSWORD=your-strong-admin-password
STAFF_PASSWORD=your-strong-staff-password
```

### 3. Run in Local Preview Mode (No Cloud Needed)
```powershell
npm.cmd run preview
```
This starts:
- **Backend API** on `http://127.0.0.1:3220` using local PGlite (`backend/data/local-postgres/`)
- **Frontend App** on `http://127.0.0.1:5173` (proxying `/api/*` to the backend)

| Page | URL | Sign-In |
| :--- | :--- | :--- |
| **Guest Website** | `http://127.0.0.1:5173/` | Public |
| **Table QR Ordering** | `http://127.0.0.1:5173/t/1` | Approved via Reception |
| **Reception Console** | `http://127.0.0.1:5173/reception` | `STAFF_PASSWORD` |
| **Admin Panel** | `http://127.0.0.1:5173/admin` | `ADMIN_PASSWORD` |

---

## Connect Supabase (Cloud Mode)

1. Open your Supabase project's **SQL Editor** and run [`backend/supabase/schema.sql`](backend/supabase/schema.sql) once.
   - All tables live in a locked `kesari_private` schema with RLS enabled and `REVOKE ALL FROM public`.
   - The backend talks to Postgres exclusively via `SECURITY DEFINER` RPCs (`public.kesari_*`) granted only to `service_role`.
2. Add your Supabase credentials to `backend/.env` (**server-only — never place in `frontend/`**):
   ```env
   SUPABASE_URL=https://<project-ref>.supabase.co
   SUPABASE_SECRET_KEY=<your-supabase-secret-or-service-role-key>
   ```
3. Start both servers in cloud mode:
   ```powershell
   npm.cmd run dev
   ```
   *(Cloud mode never silently falls back to local storage.)*

---

## Environment Variables

### Backend (`backend/.env`)

| Variable | Required | Default | Description |
| :--- | :---: | :--- | :--- |
| `ADMIN_PASSWORD` | Yes | — | Admin password for `/admin` (min 12 chars, distinct from staff) |
| `STAFF_PASSWORD` | Yes | — | Reception password for `/reception` (min 12 chars) |
| `SUPABASE_URL` | Cloud | — | Supabase Project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_SECRET_KEY` | Cloud | — | Supabase Secret / `service_role` key (server-only) |
| `PORT` | No | `3220` | Backend HTTP port |
| `HOST` | No | `127.0.0.1` | Backend bind address |
| `FRONTEND_ORIGIN` | Prod | Local Vite | Comma-separated allowed CORS origins (supports wildcards like `https://*.vercel.app`) |
| `BASE_URL` | Prod | — | Public frontend origin embedded in Table QR links |
| `HTTPS` | Prod | `0` | Set to `1` behind HTTPS so cookies get the `Secure` flag |
| `COOKIE_SAMESITE` | Prod | `lax` | Set to `none` (with `HTTPS=1`) when frontend & backend are on different sites |
| `TRUST_PROXY` | Prod | — | Set to `1` behind a reverse proxy for accurate client IP & protocol |
| `DATA_DIR` | No | `backend/data` | Override directory for local DB and archived PDF reports |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_API_URL` | *(empty)* | Leave empty for Vite proxy or same-origin `/api` proxy; set to API origin for subdomain setups |
| `API_PROXY_TARGET` | `http://127.0.0.1:3220` | Local Vite dev/preview proxy target |

---

## Available Scripts

Run from the **project root**:

| Command | Description |
| :--- | :--- |
| `npm.cmd run dev` | Start Supabase-backed backend (`:3220`) + Vite frontend (`:5173`) |
| `npm.cmd run preview` | Start local PGlite backend (`:3220`) + Vite frontend (`:5173`) |
| `npm.cmd run dev:backend` | Run backend only (Supabase mode) |
| `npm.cmd run preview:backend` | Run backend only (local PGlite mode) |
| `npm.cmd run dev:frontend` | Run Vite frontend dev server only |
| `npm.cmd run build` | Build optimized, code-split frontend into `frontend/dist/` |
| `npm.cmd run start` | Start production backend API server |

You can also run `npm.cmd run dev`, `npm.cmd start`, or `npm.cmd run preview` directly inside `backend/`.

---

## API Overview

| Group | Endpoints | Access |
| :--- | :--- | :--- |
| **Public** | `GET /api/health`, `GET /api/config`, `GET /api/photos/:id` | Public |
| **Guest** | `POST /api/guest/state`, `POST /api/guest/order`, `POST /api/guest/help` | Approved table cookie + IP |
| **Reception** | `POST /api/login`, `GET /api/staff/data`, `GET /api/staff/events` (SSE), `POST /api/staff/:action`, `GET /api/staff/qr/:n[?download=1]`, `GET /api/staff/pdf/:month` | Staff cookie (`HttpOnly`) |
| **Admin** | `POST /api/manage/login`, `POST /api/manage/logout`, `GET/POST /api/manage/menu`, `POST /api/manage/tables`, `POST /api/manage/photo` | Admin cookie (`HttpOnly`) |

---

## Security & Performance

- **Database Isolation:** All tables reside in `kesari_private` with RLS enabled and zero public grants; access occurs strictly through parameterized `service_role`-only RPCs.
- **Session & CSRF Hardening:** Constant-time password verification, `HttpOnly` + `SameSite=Lax` cookies, mandatory `X-Kesari: 1` header on state-changing requests, and escalating login lockouts (`5 wrong → 60s`, `5 more → 600s`).
- **Fast Page Loads:** Backend 15-second in-memory `/api/config` caching (parallel RPCs + immediate invalidation on menu/table edits), `sessionStorage` stale-while-revalidate hydration on Home, and section-by-section lazy chunk loading.

---

## Production Deployment

Authentication relies on `HttpOnly`, `SameSite=Lax` cookies (essential for iOS Safari reliability). Choose one of two topologies:

1. **Same-Origin `/api` Proxy *(Recommended)***
   - Serve `frontend/dist` from your web server / reverse proxy and forward `/api/*` to the Express backend.
   - Frontend build: leave `VITE_API_URL` empty.
   - Backend env: set `BASE_URL=https://your-domain.com`, `HTTPS=1`, and `TRUST_PROXY=1`.
2. **Same-Site Subdomains**
   - Host frontend on `https://app.your-domain.com` and API on `https://api.your-domain.com`.
   - Frontend build: set `VITE_API_URL=https://api.your-domain.com`.
   - Backend env: set `FRONTEND_ORIGIN=https://app.your-domain.com`, `BASE_URL=https://app.your-domain.com`, `HTTPS=1`, and `TRUST_PROXY=1`.

### Recommended Frontend Security Headers
Configure your static host or reverse proxy serving `frontend/dist` with:
- `Content-Security-Policy: default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; frame-src https://www.google.com; frame-ancestors 'none'; base-uri 'none'` *(add your API origin to `connect-src` and `img-src` when using a separate API subdomain)*
- `X-Content-Type-Options: nosniff`
