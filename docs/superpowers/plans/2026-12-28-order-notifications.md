# Reception New-Order Notifications Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add real-time visual banners, 2-tone Web Audio chimes, and tab-title updates to Reception whenever a guest places a new order.

**Architecture:** Extract pure order-alert diffing, auto-pruning, and document-title priority helpers into `frontend/src/utils/orderAlerts.js`, wire them into `frontend/src/components/reception/ReceptionAlerts.jsx` over the existing SSE-driven `active` visits prop, style `.order-alert` in `frontend/src/styles/floor-map.css`, and verify with unit + Playwright E2E tests.

**Tech Stack:** React 19 (ESM), Web Audio API, Vite 6, `node:test`, Playwright (`msedge`).

**Spec:** `docs/superpowers/specs/2026-12-28-order-notifications-design.md`

## Global Constraints

- Zero backend API or database changes (`POST /api/guest/order` already broadcasts SSE `refresh`).
- Order chimes ring once per newly arrived order (never repeating every 20s like Help/Approval).
- Pre-existing open orders present on initial Reception load must never trigger chimes or banners.
- Existing Reception alerts (Approval, Help, 20s repeat, responsive/print layout) and all 23 existing unit tests + Playwright E2E assertions must remain green.

## Review Focus

1. **Initial load with open orders:** Signing into Reception when tables already have unserved orders must seed `seenKeys` silently with zero chimes and zero banners (pinned in Task 1).
2. **Item count uses summed quantities, not line count:** An order with `[{ qty: 3 }, { qty: 2 }]` must report `"5 items"`, and `[{ qty: 1 }]` must report `"1 item"` (pinned in Task 1).
3. **Auto-pruning served/closed orders:** If an order is marked `served` or its visit closes before staff dismisses the banner, the alert must disappear automatically (pinned in Task 1).
4. **Deferred chime when AudioContext is locked:** If a new order arrives before audio is unlocked, chime once upon unlock rather than dropping forever or repeating on every 3s poll (pinned in Task 2).
5. **Title priority order:** `Approval requested` > `Help` > `New order` > `${restaurantName} · Reception` (pinned in Task 1 & Task 2).

---

### Task 1: Pure Order-Alert Helpers (`frontend/src/utils/orderAlerts.js`)

**Files:**
- Create: `frontend/src/utils/orderAlerts.js`
- Modify: `package.json` (`test:unit` script to include `tests/frontend-*.test.js`)
- Test: `tests/frontend-order-alerts.test.js`

**Interfaces:**
- Produces `frontend/src/utils/orderAlerts.js`:
  - `orderKey(visitId, orderIndex) => string` (`"${visitId}-${orderIndex}"`)
  - `formatItemCount(count) => string` (`"1 item"` or `"${count} items"`)
  - `collectNewOrders(activeVisits, seenKeysOrNull) => { nextSeen: Set<string>, added: Array<{ key, visitId, table, orderNum, itemCount }> }`
  - `pruneUnreadOrders(unreadOrders, activeVisits) => Array<...>`
  - `formatReceptionTitle({ restaurantName, pending, helpRequests, unreadOrders }) => string`

- [ ] **Step 1: Write failing unit tests in `tests/frontend-order-alerts.test.js`**

Write `node:test` tests importing `frontend/src/utils/orderAlerts.js` covering:
```js
// 1. Review Focus #1: seenKeys === null seeds existing open orders silently (added: [])
// 2. Review Focus #2: subsequent new unserved order returns added entry with summed qty itemCount
//    and formatItemCount(1) === "1 item", formatItemCount(5) === "5 items"
// 3. Already-seen orders do not appear in added again; newly closed visits are dropped from nextSeen
// 4. Review Focus #3: pruneUnreadOrders removes alerts when order.served is set or visit closes
// 5. Review Focus #5: formatReceptionTitle prioritizes pending > helpRequests > unreadOrders > default
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/frontend-order-alerts.test.js`
Expected: FAIL (`Cannot find module` / `ERR_MODULE_NOT_FOUND` for `orderAlerts.js`).

- [ ] **Step 3: Implement `frontend/src/utils/orderAlerts.js` and add `tests/frontend-*.test.js` to `package.json` `test:unit`**

Implement all 5 exported pure functions cleanly in `frontend/src/utils/orderAlerts.js`. Update root `package.json` `test:unit` to `"node --test tests/backend-*.test.js tests/dev-and-config.test.js tests/frontend-*.test.js"`.

- [ ] **Step 4: Run unit tests to verify they pass**

Run: `npm.cmd run test:unit`
Expected: All unit tests PASS (23 existing + new `frontend-order-alerts` tests).

---

### Task 2: Reception Alert UI, 2-Tone Order Chime, Styling & E2E Coverage

**Files:**
- Modify: `frontend/src/components/reception/ReceptionAlerts.jsx`
- Modify: `frontend/src/styles/floor-map.css`
- Modify: `tests/restaurant.test.js`

**Interfaces:**
- Consumes: `frontend/src/utils/orderAlerts.js` (`collectNewOrders`, `pruneUnreadOrders`, `formatReceptionTitle`, `formatItemCount`).
- Produces:
  - Updated `ReceptionAlerts` rendering clickable `"New order · Table N (X items)"` + `"Dismiss"` buttons inside `<div role="alert">`, playing a 2-tone chime (`660 Hz` → `880 Hz`) once per new order, and updating `document.title` with `formatReceptionTitle`.

- [ ] **Step 1: Add failing Playwright E2E assertions in `tests/restaurant.test.js`**

After Guest places Order 1 and Order 2 (before clicking `"Request help"`):
```js
// 1. After Order 1: Reception alertTones increases by at least 2 (from >=3 to >=5),
//    "New order · Table 1 (1 item)" appears inside Reception alerts, and document.title matches /New order: Table 1/
// 2. Clicking "Dismiss" removes Order 1's alert without opening the dialog
// 3. After Order 2: "New order · Table 1 (1 item)" appears again and alertTones increases by at least 2 more (>=7)
// 4. Clicking "New order · Table 1 (1 item)" opens Table 1's Orders & bill dialog and clears the order alert
//    (close the dialog before continuing to Request help so subsequent steps remain unchanged)
```

- [ ] **Step 2: Implement order notifications in `ReceptionAlerts.jsx` and `.order-alert` styling in `floor-map.css`**

- In `ReceptionAlerts.jsx`:
  - Add `ringOrder()` playing two ascending tones (`660 Hz` at `t`, `880 Hz` at `t + 0.18`, ~0.16s each) through the shared `audio` `AudioContext`.
  - Track `seenOrdersRef = useRef(null)`, `pendingOrderChimeRef = useRef(false)`, and `const [unreadOrders, setUnreadOrders] = useState([])`.
  - On `active` updates: run `collectNewOrders(active, seenOrdersRef.current)`, update `seenOrdersRef.current = nextSeen`, update `unreadOrders` via `pruneUnreadOrders([...prev, ...added], active)`. If `added.length > 0`, mark `pendingOrderChimeRef.current = true`.
  - When `pendingOrderChimeRef.current && ready`: attempt `ringOrder()`; if `true`, clear `pendingOrderChimeRef.current = false`, else `setReady(false)` (Review Focus #4).
  - Use `formatReceptionTitle({ restaurantName, pending, helpRequests: requests, unreadOrders })` for `document.title`.
  - Render each unread order in `<div role="alert">` as `<div className="order-alert">` with:
    - `<button onClick={() => { setUnreadOrders(prev => prev.filter(x => x.visitId !== o.visitId)); select(o.visitId); }}>New order · Table {o.table} ({formatItemCount(o.itemCount)})</button>`
    - `<button className="light" onClick={() => setUnreadOrders(prev => prev.filter(x => x.key !== o.key))}>Dismiss</button>`
- In `floor-map.css`: add `.order-alert` flex banner styling matching `.approval` (distinct warm-green/kitchen highlight `#e1f1e6` with `#477662` border so it visually stands apart from amber Approval and red Help alerts).

- [ ] **Step 3: Format, build, and run the full unit + E2E test suite**

Run:
1. `npm.cmd run format`
2. `npm.cmd run build`
3. `npm.cmd run test:unit`
4. `node tests/restaurant.test.js`

Expected: All unit tests PASS, Vite builds cleanly, and Playwright E2E prints `Passed <tempdir>`.
