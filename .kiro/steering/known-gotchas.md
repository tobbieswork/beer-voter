---
inclusion: always
---

# Known gotchas

Things that already cost time in this repo. Check here before debugging.

## Auth and security

- **Use `getAuthUserFromHeader` to identify a user from a Bearer header.** PIN tokens are signed with the same `JWT_SECRET`, so `verifyAuthToken` alone accepts a PIN token. `getAuthUserFromHeader` rejects tokens without a `userId`.
- **Never trust `creator*` or `userId` fields from a request body.** Take identity from the token. `POST /api/events` returns 401 without a user token.
- `server/db.json` is committed as an empty sample. Real data (a PIN, an email, a password hash) was removed from it in `ac3f961` but still exists in git history; do not put new data there.
- Do not paste or print tokens, client secrets or keys. Check only that a secret has a version.

## Server and data

- `server/index.ts` keeps `/* global process */` on line 1.
- Supabase with a missing `users` table does not crash: the server falls back to the local file and logs it. Always check `/api/ping` `storage`.
- Local writes go to `DB_FILE` or `server/db.json`. Tests and E2E must set `DB_FILE`, or they overwrite the sample.
- WebSocket actions closer than 500 ms are dropped by the server. The client queues and paces them; do not remove that when touching `useWebSocket`.
- One Cloud Run instance only (in-memory cache, no Redis). A change that assumes shared state across instances needs `REDIS_URL` first.
- `tsx` must stay in `dependencies` (production start runs it).

## Frontend

- Google (`ux_mode="redirect"`) and GitHub sign-in reload the page. Pending actions live in sessionStorage (`beervote_pending_intent`, `beervote_return_to`), not in closures.
- Do not call `setState` synchronously in `useEffect` (GOLDEN_RULES). Writing to storage in an effect is fine.
- A Tailwind class with no token does nothing and gives no error. `node scripts/find-undefined-classes.mjs` finds them (CI runs it).
- Vite bakes `VITE_*` into the bundle at build time.
- Dialogs render in a portal; test them with `getByRole('dialog' | 'alertdialog')`, not by DOM position.
- `CLAUDE.md` is older than `AGENTS.md` (for example it says there are no tests). Trust `AGENTS.md`.

## Tests

- Vitest runs everything under jsdom (the setup file needs `localStorage`), including server tests. Do not add `@vitest-environment node`.
- Server route tests: set `process.env.DB_FILE` to a temp file before importing the store, and `vi.mock('../../server/redis')`, because the WebSocket server is not started in tests.
- E2E starts its own production build on `127.0.0.1:4173` with `test-results/e2e-db.json` and `E2E_DISABLE_RATE_LIMIT=1`. Create test users through `registerGuest` and events through `createEvent` in `tests/e2e/helpers.ts` (they send the Bearer token).
- A fresh git worktree has no `node_modules`; run `npm ci` first. Bind any dev server to `127.0.0.1`.
