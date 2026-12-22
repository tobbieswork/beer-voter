# AGENTS.md

## Commands

```bash
npm run dev         # Concurrent: Vite (5173) + Express/WS (3001). Vite proxies /api -> 3001.
npm run build       # Vite build -> dist/
npm run start       # Production: single Express+WS server (3001, or $PORT) serving dist/ + API + WS
npm run server      # Express+WS only (tsx server/index.ts) — also used standalone for LAN sharing
npm run client      # Vite dev server only (5173)
npm run lint        # ESLint — checks *.js/*.jsx AND *.ts/*.tsx (via typescript-eslint)
npm run format      # Prettier — format all files
npm run format:check # Prettier — check formatting without changes
npm run preview     # Vite preview of production build
npm run ui:audit    # Counts of UI debt (raw buttons, i18n ternaries, hex colours...). CI fails if a count rises
npm run e2e         # Playwright (phone 390x844 + desktop 1280x800), builds and starts its own server
```

No `typecheck` script — always run `npx tsc --noEmit` after changes (type errors won't block dev/build).
Tests: `npx vitest run` (unit/component/server, `tests/**` except `tests/e2e/`), `npm run e2e` (Playwright, `tests/e2e/`, own server on 127.0.0.1:4173 with a throwaway DB `test-results/e2e-db.json`). `npm run e2e:baseline` stores screenshots + axe results.
Verify in order: `npm run lint` → `npx tsc --noEmit` → `npm run format:check` → `npx vitest run` → `npm run ui:audit` → `npm run e2e` (UI changes).

Deploy is **Cloud Run**, run by the user with `./scripts/deploy-cloudrun.sh`. Details: [DEPLOYMENT.md](DEPLOYMENT.md) and `.kiro/steering/deploy.md`.

## Golden Rules for Agents

All AI agents working on this project must strictly adhere to [docs/GOLDEN_RULES.md](docs/GOLDEN_RULES.md):

- **Zero Tolerance for `any`**: Explicit types only.
- **Never Disable Linter Rules**: No `/* eslint-disable ... */` or `@ts-ignore`.
- **No Synchronous `setState` in `useEffect`**: Derive state or use async cleanup patterns.
- **Verification Pipeline**: Always run `npm run lint` -> `npx tsc --noEmit` -> `npm run format:check`.
- **Tests first**: write the failing test, then the code. One conventional commit per task.

Steering files for agents live in `.kiro/steering/` (`deploy.md`, `ui-standard.md`, `known-gotchas.md`).

## Architecture

Single-repo full-stack TypeScript. Tailwind v4 + Craft Pollen tokens (see Styling).

### Server (`server/`) — Modular Backend

One Express process (port 3001 locally, `$PORT` = 8080 on Cloud Run) bootstrapped in `server/index.ts` with submodules:

- `server/routes/` — REST controllers: `auth.ts` (guest register/login, Google, GitHub OAuth, device-link QR codes), `events.ts` (list, detail, create, verify-pin, delete)
- `server/db/` — Database layer, cache, Supabase sync & migrations (`store.ts`, `types.ts`, `client.ts`, `migration.ts`, `adapters/`)
- `server/websocket/` — Real-time WS connection manager and event handlers (`server.ts`, `handlers.ts`)
- `server/redis.ts` — Optional Redis pub/sub for multi-instance WS (off unless `REDIS_URL` is set)
- `server/utils/` — JWT helpers (`jwt.ts`), Google verify (`auth.ts`), one-time device-link codes (`deviceLink.ts`)
- Static files from `dist/` with SPA fallback — ONLY when `dist/` exists (production). New client routes need no server change.

**Important:** `server/index.ts` requires `/* global process */` directive for TS to recognize `process.env`. Always keep it on line 1. All imports must remain at top of files.

### Database: dual-mode, in-memory cache

- **Supabase**: If `SUPABASE_URL` + `SUPABASE_KEY` are set, syncs with relational Postgres tables (`users`, `events`, `options`, `votes`, `comments`). Schema lives in `supabase/migrations/` and must be applied by hand (SQL editor or `supabase db push`); the app does not create tables.
- **Local**: Falls back to `server/db.json` (committed as an **empty sample**; never commit real data). `DB_FILE` env overrides the path (E2E and server tests use it).
- **Cache**: In-memory `cacheDB` front. Writes update cache, then persist async.
- `GET /api/ping` returns `storage: 'supabase' | 'local' | 'local-fallback'`. `local-fallback` on production means Supabase failed and data will be lost on restart.

### Frontend (`src/`)

React 19 with `react-router-dom`. State in custom hooks (`useUser`, `useWebSocket`, `useRequireIdentity`). Global layout, routes and providers in `App.tsx`.

Routes: `/` (Lounge), `/mine` (Kèo Của Tôi), `/new` (create, draft in sessionStorage), `/join` (room code), `/events/:id`, `*` (not found). There are no create/join modals; the sign-in dialog (`GuestJoinModal`) opens only when an action needs an identity.

### Cross-cutting: types in src/types/

Shared interfaces (`User`, `EventData`, `EventOption`, `EventVote`, `EventComment`, `OptionPayload`, `CommentPayload`, `LockPayload`) are exported from `src/types/index.ts`. Import them from `'../types'` (relative to `src/components/`).

## Styling: Craft Pollen tokens + Tailwind v4

- **[design.md](design.md) is the rulebook** (tokens, components, copy, flows). Read it before any UI change. Summary in `.kiro/steering/ui-standard.md`.
- Light **Craft Pollen** theme only. Tokens live in `src/index.css` (`:root` + Tailwind `@theme`): `bg-gold` (primary fill), `text-gold-text` (amber as text), `text-text-muted`, `border-input`, etc.
- New UI uses Tailwind classes and the primitives in `src/components/ui/`. Do not add new rules to `src/App.css`; it is being reduced to base styles and keyframes (spec 003).
- Lint warns on `alert`/`confirm`, raw `<button>` outside `ui/`, `i18n.language === …` ternaries and hex colours. Do not add new ones; `npm run ui:audit` fails CI if a count goes up (baseline in `scripts/ui-audit-baseline.json`; lower it when you fix some).
- Responsive: phone-first, breakpoints 360 / 480 / 768 / 1024 px, plus iOS safe-area insets.

### Font

- `Outfit` from Google Fonts (weights 300-800) — loaded in `index.css`

## Auth & PIN

- **Guest**: register with username + password (`POST /api/auth/register-guest`), returns a 24h JWT stored as `beervote_auth_token`.
- **Google / GitHub OAuth**: Google via `@react-oauth/google` + `POST /api/auth/google`; GitHub via `/api/auth/github/login` and `/github/callback`. After OAuth the page reloads; the pending action and return path survive in sessionStorage.
- **Device link (QR)**: `POST /api/auth/device-link` makes a one-time code (not the token); `POST /api/auth/device-link/redeem` exchanges it once.
- **Creating an event needs a Bearer token.** `POST /api/events` takes the creator from the token and ignores any `creator*` field in the body (401 without a valid user token).
- **Creator rights** (delete, lock, unlock) are checked by comparing the token's `userId` with `event.creatorId`. There is no separate creator token.
- **Event PIN**: 6-digit, SHA-256 hashed (`partyPinHash`). `partyPin` is stored only as AES-256-GCM ciphertext (`server/utils/pinVault.ts`, key derived from `JWT_SECRET`) so the creator can read it back; `GET /api/events/:id` decrypts it for the creator only. Changing `JWT_SECRET` hides the PIN from the creator but never blocks unlock. `initDB` encrypts any leftover plain-text PIN once (`migrateLegacyPins`). Verified via `POST /api/events/:id/verify-pin` → `{ valid, pinToken }`. The PIN token is a JWT (24h) signed with `JWT_SECRET`.
- Server enforces PIN on `GET /api/events/:id` (`X-Pin-Token` header → 403), `WS JOIN_EVENT`, and all mutation WS handlers. The creator (by token) skips the PIN; a forgotten PIN is otherwise a lock-out.
- Guests can view events without any identity; vote, propose, comment and create ask for one and continue after sign-in (`useRequireIdentity`).

### Browser storage keys

| Key                                                                                                                        | Where          | Purpose                              |
| -------------------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------ |
| `beervote_user_*` (`id`, `nickname`, `real_name`, `username`, `auth_method`, `avatar`, `google_id`), `beervote_auth_token` | localStorage   | User identity and JWT                |
| `beervote_pin_token_<eventId>`                                                                                             | localStorage   | Verified PIN token per event         |
| `beervote_visited_events`                                                                                                  | localStorage   | Array of visited event IDs           |
| `beervote_lang`, `beervote_bank_info`                                                                                      | localStorage   | Language, bill-splitter bank details |
| `beervote_pending_intent`, `beervote_return_to`                                                                            | sessionStorage | Action to resume after sign-in       |
| `beervote_create_draft`                                                                                                    | sessionStorage | `/new` draft (never holds the PIN)   |

## WebSocket protocol

500ms rate limit per client (server drops faster actions; the client queues and paces them). Auto-reconnect after 3s.

| Client → Server                                                                 | Server → Client                      |
| ------------------------------------------------------------------------------- | ------------------------------------ |
| `JOIN_EVENT` (eventId, pinToken?, authToken?)                                   | `EVENT_UPDATED` (eventId, eventData) |
| `JOIN_DASHBOARD`                                                                | `DASHBOARD_UPDATED` (events)         |
| `VOTE_TOGGLE` (eventId, optionId, authToken)                                    | `EVENT_DELETED` (eventId)            |
| `ADD_OPTION` (eventId, optType, value, authToken)                               |                                      |
| `ADD_COMMENT` (eventId, content, authToken)                                     |                                      |
| `LOCK_EVENT` (eventId, finalDateTime, finalLocation, finalBeerStyle, authToken) |                                      |
| `UNLOCK_EVENT` (eventId, authToken)                                             |                                      |

WS URL auto-detects dev vs production: port 5173 → `ws://localhost:3001`, otherwise same host.

## Data model

`Events → Options (datetime/location/beer) → Votes → Comments`, plus `users`.

## Lint / Type quirks

- `eslint.config.js` covers both `**/*.{js,jsx}` and `**/*.{ts,tsx}` (via typescript-eslint)
- `eslint-config-prettier` is integrated — disables format-conflicting ESLint rules
- Prettier config (`.prettierrc`): semis, single quotes, trailing commas (es5), 2-space indent, 100 print width
- `vite.config.js` is `.js` (not `.ts`)
- `tsconfig.json`: strict mode on, but `noUnusedLocals` and `noUnusedParameters` are `false`
- `src/vite-env.d.ts` provides `import.meta.env` types — don't delete
- Both `src/` and `server/` compile under the same tsconfig (bundler module resolution)
- **Strict Any Type Rule**: Do NOT use `any` types in any backend or frontend TS files. Do NOT use `/* eslint-disable @typescript-eslint/no-explicit-any */` or similar comments to bypass compiler / linter rules. Always specify explicit type interfaces, even for row structures coming from database adapters.

## Code conventions

- Vietnamese comments in code, English identifiers
- Prettier handles formatting — run `npm run format` to auto-format changes
- `.cursor/rules/` and `opencode.json` (reviewer agent) exist; `.github/workflows/ci.yml` runs lint, tsc, format, ui:audit, vitest, E2E and build
- Server uses `express.json()` middleware; always send JSON with `Content-Type: application/json`
- Server tests that import routes set `DB_FILE` to a temp file and `vi.mock` `server/redis` (the WS server is not started)

## Env vars (`.env.example`)

| Var                              | Used by          | Notes                                                                           |
| -------------------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `VITE_GOOGLE_CLIENT_ID`          | Frontend (build) | Google OAuth client ID, baked into the bundle at build time                     |
| `VITE_GITHUB_CLIENT_ID`          | Frontend (build) | GitHub OAuth client ID, baked in at build time                                  |
| `GOOGLE_CLIENT_ID`               | Server           | Google token verification                                                       |
| `GITHUB_CLIENT_ID` / `_SECRET`   | Server           | GitHub OAuth                                                                    |
| `JWT_SECRET`                     | Server           | Signs auth and PIN tokens. Required in production (random per start if missing) |
| `SUPABASE_URL` / `SUPABASE_KEY`  | Server           | Optional. Triggers cloud DB mode. Service role key.                             |
| `REDIS_URL`                      | Server           | Optional. Only needed with more than one instance                               |
| `ALLOWED_ORIGINS`                | Server           | Comma-separated CORS whitelist                                                  |
| `PORT` / `HOST`                  | Server           | Default 3001 / 0.0.0.0. Cloud Run sets `PORT=8080`                              |
| `DB_FILE`                        | Server           | Path of the local JSON DB (tests)                                               |
| `SENTRY_DSN` / `VITE_SENTRY_DSN` | Server / build   | Optional                                                                        |
| `E2E_DISABLE_RATE_LIMIT`         | Server           | E2E only, never set in production                                               |

## Key files

| Path                                    | Role                                                                                       |
| --------------------------------------- | ------------------------------------------------------------------------------------------ |
| `server/index.ts`                       | Express bootstrap: middleware, rate limits, routes, static, WS, DB                         |
| `server/routes/events.ts`               | Event REST (list, detail, create with Bearer, verify-pin, delete)                          |
| `server/routes/auth.ts`                 | Guest, Google, GitHub, device-link                                                         |
| `server/db/store.ts`                    | Cache, local file, Supabase sync, storage mode                                             |
| `server/db.json`                        | Empty local DB sample                                                                      |
| `src/App.tsx`                           | Routes, identity guard wiring, WS lifecycle, sign-in dialog                                |
| `src/index.css`                         | Tokens (`:root` + `@theme`), resets, fonts                                                 |
| `src/App.css`                           | Legacy global styles (being removed, spec 003 M5)                                          |
| `src/components/ui/`                    | Primitives: Button, TextField, PinField, Modal, ConfirmDialog, Sheet, Toast, EmptyState... |
| `src/components/CreateEvent.tsx`        | `/new` page with draft and discard confirm                                                 |
| `src/components/JoinPage.tsx`           | `/join` page                                                                               |
| `src/components/EventDetail.tsx`        | Core voting/commenting/lock UX                                                             |
| `src/components/Dashboard.tsx`          | Lounge and Kèo Của Tôi list (prop `view`)                                                  |
| `src/components/GuestJoinModal.tsx`     | Sign-in dialog (guest + Google + GitHub)                                                   |
| `src/hooks/useRequireIdentity.ts`       | Identity-on-action guard                                                                   |
| `docs/specs/003-ui-ux-standardization/` | Current UI spec: PRD, tech spec, progress, known issues                                    |
| `scripts/deploy-cloudrun.sh`            | Cloud Run deploy (user runs it)                                                            |
