# Pre-M3 Audit Findings & Execution Handoff (2026-12-23)

This document captures actionable bugs, security gaps, and repo-hygiene items found during the post-M2 project review (at commit `6b90a26`). It is written as a direct handoff for the agent executing **Spec `003-ui-ux-standardization` (M3–M5)** so each item can be executed TDD-style (failing test first, one conventional commit per task) alongside or immediately before M3.

All rules in [`AGENTS.md`](../../../AGENTS.md), [`docs/GOLDEN_RULES.md`](../../GOLDEN_RULES.md), and [`design.md`](../../../design.md) apply:

- Zero `any`, zero `eslint-disable` / `@ts-ignore`.
- Verify after every task: `npm run lint` → `npx tsc --noEmit` → `npm run format:check` → `npx vitest run` → `npm run ui:audit` → `npm run e2e` (for UI/route changes).

---

## 1. Execution Order Overview

| Phase                                   | IDs                                | When to Run                                                                |
| :-------------------------------------- | :--------------------------------- | :------------------------------------------------------------------------- |
| **Phase A — Security & Route Fixes**    | `S-3`, `S-4`, `K-17`, `S-5`, `S-6` | **Before M3** (small, isolated fixes with dedicated unit/server/E2E tests) |
| **Phase B — Repo & Dependency Hygiene** | `H-1`, `H-2`, `H-3`                | **Before or after M3** (keeps CI green and dependencies clean)             |
| **Phase C — Spec 003 M3–M5 Tie-ins**    | `K-18`, `A-1`, `A-2`, `S-2`        | **During M3 & M4** while touching those exact files                        |

---

## 2. Phase A — Security & Broken-Flow Fixes (Run Before M3)

### `S-3` (P0 Security): PIN-protected `EVENT_UPDATED` payload leaked to Dashboard WebSocket clients

- **Where**: [`server/websocket/server.ts`](../../../server/websocket/server.ts) (`broadcastToLocalClients`, lines 94–104) and [`server/websocket/handlers.ts`](../../../server/websocket/handlers.ts) (`JOIN_DASHBOARD`, lines 82–85).
- **Problem**:
  `broadcastToLocalClients(eventId, eventData)` sends `EVENT_UPDATED` (containing full `EventDetailPayload`: options, votes, voter names/emails, and comments) to every WebSocket client where:
  ```ts
  info.currentEventId === eventId || info.currentEventId === 'dashboard';
  ```
  Because `JOIN_DASHBOARD` requires no authentication and no PIN token, any unauthenticated client on `'dashboard'` receives full real-time event details for PIN-protected events whenever someone votes or comments—bypassing the PIN check enforced on `GET /api/events/:id` and `WS JOIN_EVENT`.
  Meanwhile, `'dashboard'` clients on the frontend ([`src/hooks/useWebSocket.ts`](../../../src/hooks/useWebSocket.ts) lines 126–133) ignore `EVENT_UPDATED` anyway and only consume `DASHBOARD_UPDATED` (which is already sent separately via `publishDashboardUpdate()`).
- **Required Fix**:
  1. Write a server/WS test proving that a client subscribed via `JOIN_DASHBOARD` does **not** receive `EVENT_UPDATED` frames for an event (especially a PIN-protected event), while still receiving `DASHBOARD_UPDATED` and `EVENT_DELETED`.
  2. In `broadcastToLocalClients` (`server/websocket/server.ts`), change the recipient filter from `info.currentEventId === eventId || info.currentEventId === 'dashboard'` to `info.currentEventId === eventId`. (Keep `'dashboard'` in `broadcastDeletedToLocalClients` so the Lounge removes deleted cards immediately.)

---

### `S-4` (P1 Security): `verifyAuthToken` accepts PIN tokens (`userId: undefined`) across WS & REST

- **Where**:
  - [`server/utils/jwt.ts`](../../../server/utils/jwt.ts) (`verifyAuthToken`, lines 38–44)
  - [`server/websocket/handlers.ts`](../../../server/websocket/handlers.ts) (`verifyUserAndEvent`, line 44; `VOTE_TOGGLE` line 96; `ADD_OPTION` line 147; `ADD_COMMENT` line 203)
  - [`server/routes/auth.ts`](../../../server/routes/auth.ts) (`POST /api/auth/device-link`, line 391)
  - [`server/routes/events.ts`](../../../server/routes/events.ts) (`GET /api/events/:id`, line 58; `DELETE /api/events/:id`, line 197)
- **Problem**:
  Auth tokens and PIN tokens (`{ eventId, purpose: 'pin' }`) are signed with the same `JWT_SECRET`. `getAuthUserFromHeader` rejects tokens without a valid `userId`, **but `verifyAuthToken` does not**.
  In `server/websocket/handlers.ts`, `const user = auth.userPayload; if (!user) break;` passes when a client sends a `pinToken` in the `authToken` field! That allows inserting votes, options, and comments with `userId: undefined`.
- **Required Fix**:
  1. Write unit/server tests verifying that passing a `signPinToken(eventId)` to `verifyAuthToken(token)` returns `null`, and that WS `VOTE_TOGGLE` / `ADD_OPTION` / `ADD_COMMENT` with `authToken = pinToken` are rejected without mutating `cacheDB`.
  2. Harden `verifyAuthToken` in `server/utils/jwt.ts` so it checks `typeof payload === 'object' && payload !== null && typeof payload.userId === 'string' && payload.userId.length > 0` before returning `AuthTokenPayload` (otherwise return `null`).
  3. Optionally include `purpose: 'auth'` in `signAuthToken` while keeping backward compatibility with existing 24h user tokens that have a non-empty `userId` and `purpose !== 'pin'`.

---

### `K-17` (P1 Bug / Spec 003 M2 regression): Share links in `EventDetail` copy `/?eventId=...`, which no longer opens the event

- **Where**:
  - [`src/components/EventDetail.tsx`](../../../src/components/EventDetail.tsx) (`handleCopyLink` line 137, `handleCopySummary` line 153)
  - [`server/routes/auth.ts`](../../../server/routes/auth.ts) (`GET /api/auth/github/callback`, line 251)
  - [`src/App.tsx`](../../../src/App.tsx) (`currentEventId` memo lines 39–44 and `<Routes>` lines 464–562)
- **Problem**:
  After T2.3 introduced `/events/:id` routing, `<Route path="/" element={<Dashboard ... />} />` renders the Lounge even if `?eventId=<id>` is in the query string!
  Yet `handleCopyLink` and `handleCopySummary` in `EventDetail.tsx` still copy `${window.location.origin}/?eventId=${eventId}` instead of `${window.location.origin}/events/${eventId}`. Anyone opening a copied room link lands on the Lounge instead of the event.
- **Required Fix**:
  1. Write component/E2E tests checking that:
     - Copying the room link / summary in `EventDetail` produces `${origin}/events/${eventId}`.
     - Navigating to legacy `/?eventId=<id>` redirects (`replace: true`) to `/events/<id>` (preserving any OAuth query flags like `githubLogin=true` if present).
  2. Update `EventDetail.tsx` lines 137 & 153 to `${window.location.origin}/events/${eventId}`.
  3. Add a backward-compatibility redirect in `App.tsx` (or update `auth.ts` GitHub callback) so old `/?eventId=<id>` bookmarks/links redirect cleanly to `/events/<id>`.

---

### `S-5` (P1 Privacy): Voter & commenter `userEmail` exposed to all event viewers

- **Where**: [`server/db/store.ts`](../../../server/db/store.ts) (`getEventDetail`, lines 554–563) and [`server/db/adapters/StorageAdapter.ts`](../../../server/db/adapters/StorageAdapter.ts).
- **Problem**:
  `DBVote` and `DBComment` store `userEmail` (from Google/GitHub JWTs), and `getEventDetail` returns raw `db.votes` and `db.comments` arrays over `GET /api/events/:id` and `WS EVENT_UPDATED`. Since viewing events requires no login (Spec 003 D3), any anonymous visitor inspecting network/WS frames sees participants' email addresses.
- **Required Fix**:
  1. Add a server test asserting `GET /api/events/:id` and `getEventDetail` do **not** include `userEmail` on votes or comments.
  2. Strip `userEmail` when building `EventDetailPayload` in `getEventDetail` (`const { userEmail: _e, ...publicVote } = v`).

---

### `S-6` (P2 Reliability): Cold-start DB race condition between `server.listen()` and `initDB()`

- **Where**: [`server/index.ts`](../../../server/index.ts) (lines 136–149) and [`server/db/store.ts`](../../../server/db/store.ts) (`_isLoaded`, line 26).
- **Problem**:
  `server.listen()` starts accepting requests before `initDB()` finishes loading Supabase/local data into `cacheDB`. During Cloud Run cold starts, an early `GET /api/events/:id` returns `404` or an early local write could flush an empty `cacheDB` before load completes.
- **Required Fix**:
  1. Export an `isDBReady(): boolean` (or `waitForDB(): Promise<void>`) helper from `server/db/store.ts`.
  2. Add lightweight Express middleware on `/api` (excluding `/api/ping`, which already reports `storage: 'loading'`) that awaits `waitForDB()` (or returns `503` if init failed) before hitting route handlers, and await `waitForDB()` in `handleWebSocketMessage`.

---

## 3. Phase B — Dependency & Repo Hygiene

### `H-1`: Remove dead `firebase` dependency & run `npm audit fix`

- **Where**: [`src/firebase.ts`](../../../src/firebase.ts) and [`package.json`](../../../package.json) (`"firebase": "^12.18.0"`, `"name": "gemini-starter"`).
- **Problem**:
  `src/firebase.ts` is not imported anywhere in `src/`, `server/`, or `tests/`, and pulls in `@firebase/firestore` / `@grpc/grpc-js` (high-severity advisories). In addition, `npm audit --omit=dev` flags 19 production dependency vulnerabilities (`ws`, `body-parser`, `qs`, `proxy-addr`, `react-router-dom`, `i18next`, `semver`) that have non-breaking patch updates.
- **Required Fix**:
  1. Delete `src/firebase.ts` and `npm uninstall firebase`.
  2. Update `"name"` in `package.json` from `"gemini-starter"` to `"beer-voter"`.
  3. Run `npm audit fix` (without `--force`) and verify the full pipeline (`lint`, `tsc`, `vitest`, `build`, `e2e`).

### `H-2`: Align GitHub Actions CI Node version with Dockerfile (Node 22)

- **Where**: [`.github/workflows/ci.yml`](../../../.github/workflows/ci.yml) (lines 17 and 61) vs [`Dockerfile`](../../../Dockerfile) (`node:22-slim`).
- **Problem**: `lint-and-typecheck` and `build` run on Node `20`, while `e2e` and production `Dockerfile` run on Node `22`.
- **Required Fix**: Switch `node-version: 20` → `node-version: 22` in all jobs in `.github/workflows/ci.yml`.

### `H-3`: Replace stale `CLAUDE.md` with pointer to `AGENTS.md`

- **Where**: [`CLAUDE.md`](../../../CLAUDE.md).
- **Problem**: `CLAUDE.md` still claims _"There are no automated tests in this project"_, _"no router library"_, and _"Guest-based (no login)"_.
- **Required Fix**: Trim `CLAUDE.md` to a short pointer instructing agents to read `AGENTS.md`, `design.md`, and `docs/GOLDEN_RULES.md` as the single source of truth.

---

## 4. Phase C — Tie-Ins During Spec 003 M3 & M4

Keep these items in mind while migrating screens in **M3** and implementing the state matrix in **M4**:

1. **`K-18` (`GuestJoinModal.tsx` lines 74–87 — handle during M3 auth/modal pass)**:
   - When `POST /api/auth/google` fails, the `catch` block currently decodes the Google credential client-side with `atob()` and logs the user in **without a server `token`**. Subsequent `POST /api/events` (`401`) and WS mutations (`!user`) then fail silently.
   - **Action**: Delete the unverified `atob` fallback in `GuestJoinModal.tsx`; show an inline/localized error via `t()` instead so the user knows sign-in failed.
2. **`A-1` (`server/routes/events.ts` lines 205–217 — Golden Rule 3.2 violation)**:
   - `DELETE /api/events/:id` mutates `db.events` / `db.options` / `db.votes` / `db.comments` and calls `supabase.from('events').delete()` directly inside the route file instead of using a store mutation function.
   - **Action**: Extract `export async function deleteEvent(eventId: string): Promise<void>` into `server/db/store.ts` and call it from `server/routes/events.ts`.
3. **`A-2` (`src/App.tsx` lines 221–340 — duplicate fetch logic, handle during M4 state matrix)**:
   - `fetchEventDetail` and the `useEffect` route loader duplicate the exact same `fetch('/api/events/' + id)` + creator `JOIN_EVENT` code and currently swallow `404` / `500` errors (`console.error` only, leaving `EventDetail` stuck on `"Loading..."`).
   - **Action**: Unify into a single loader with explicit `{ status: 'loading' | 'ready' | 'not-found' | 'error' }` state when implementing M4's State Matrix (`tech-spec.md` §3).
4. **`S-2` (`partyPin` stored in plaintext next to `partyPinHash` — already in `known-issues.md`)**:
   - When building F2's one-time post-create Share Sheet (`/events/:id?created=1`, `tech-spec.md` §2 F2), consider showing the PIN once in the share sheet or encrypting `partyPin` at rest rather than storing raw digits in `events.party_pin`.
5. **UI Audit Baseline Ratchet (`scripts/ui-audit-baseline.json`)**:
   - Current baseline: `rawButtonsOutsideUi: 33`, `i18nLanguageTernaries: 134`, `hexColorsInTsx: 22` (note: 1 hex warning is in `src/components/ui/Badge.tsx:36`), `inlineStyles: 5`, `appCssLines: 2063`.
   - After each M3 commit (`T3.1`–`T3.5`), run `node scripts/ui-audit.mjs --update` to ratchet down the baseline and flip ESLint `no-restricted-syntax` from `'warn'` to `'error'` for the migrated folder.
