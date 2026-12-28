# Reception New-Order Notifications Design

**Date:** 2026-12-28
**Status:** Approved

## Intent & Why
Reception currently receives visual and audio alerts for table approval requests and guest help requests, but newly placed food orders only appear quietly in `LiveOrders`. Adding real-time new-order notifications ensures staff notice incoming kitchen orders immediately.

## Goals, Non-Goals & Anti-Goals
- **Goals:** Play a distinct 2-tone Web Audio chime once per newly arrived order, display an actionable `New order · Table N` notification in `ReceptionAlerts` (showing item count, opening the table's Orders & bill modal on click, with a `Dismiss` option and auto-clear when served/closed), update `document.title` below Approval/Help priority, and cover with unit + Playwright E2E tests.
- **Non-Goals:** No backend API changes, no DB persistence of notification read state, no browser push/service-worker notifications.
- **Anti-Goals:** Repeating order alarms every 20s while food cooks; blasting chimes for already-open orders when Reception first signs in or reloads.

## Approaches
- **Extend `ReceptionAlerts` over existing SSE (`v.orders`) *(Chosen)*:** Zero backend/DB changes; `POST /api/guest/order` already triggers `receptionEvents.changed()`.
- **Backend notification table / separate SSE event type *(Rejected)*:** Duplicates state already carried in `visits[].orders` and adds unnecessary persistence/API complexity.

## Design Summary
- Pure state helpers in `frontend/src/utils/orderAlerts.js`:
  - `collectNewOrders(active, seenKeys)` returns `{ nextSeen, added }` (seeding silently when `seenKeys === null`; counting total item quantities `sum(line.qty)` per order).
  - `pruneUnreadOrders(unread, active)` drops alerts whose order is now `served` or whose visit is closed.
  - `formatReceptionTitle({ restaurantName, pending, helpRequests, unreadOrders })` enforces priority: `Approval requested` > `Help` > `New order` > `${restaurantName} · Reception`.
- `ReceptionAlerts.jsx`:
  - Adds a 2-tone ascending kitchen chime (`ringOrder()`, 660 Hz → 880 Hz) rung once when new orders arrive (deferred once if `AudioContext` is not yet unlocked).
  - Renders each unread order notification in `<div role="alert">` with a primary button (`New order · Table N (X items)` → opens `select(visitId)` and clears unread alerts for that visit) and a `Dismiss` button.
- Styling in `frontend/src/styles/floor-map.css`: distinct `.order-alert` banner style consistent with `.approval` and `.alert` (hidden in `@media print`).
- Tests: unit tests in `tests/frontend-order-alerts.test.js` and Playwright E2E assertions in `tests/restaurant.test.js`.
