# Progress (2026-12-23)

Branch `feat/003-m1-primitives` (on top of `docs/003-ui-ux-standardization` and `feat/003-m0-rules-guards`). Local only, nothing pushed.

## Done

| Task         | Result                                                                                                                                                                                    |
| :----------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T0.1         | Playwright harness (phone 390×844 + desktop 1280×800, production build, own DB). Characterization tests for F1–F5                                                                         |
| T0.2         | Craft Pollen tokens tuned for WCAG AA. axe colour-contrast: 151 nodes → 0                                                                                                                 |
| T0.3         | ESLint UI guards (warn), `npm run ui:audit` (CI fails if a count rises), CI runs vitest + E2E + class check                                                                               |
| T0.4         | `design.md` rewritten as the rulebook; `AGENTS.md`, `GOLDEN_RULES.md` aligned                                                                                                             |
| T1.1         | Toast provider (queue, aria-live); alerts in EventDetail and delete flow replaced                                                                                                         |
| T1.2         | TextField, PinField; PIN dialog and create-form PIN use PinField                                                                                                                          |
| T1.3         | Modal focus trap + return focus + scroll lock; ConfirmDialog; Sheet                                                                                                                       |
| T1.4         | IconButton, EmptyState, Skeleton, Banner; Button focus ring + aria-busy                                                                                                                   |
| T2.1         | Proven: guests without identity get real-time updates (no server change needed)                                                                                                           |
| T2.2         | `useRequireIdentity` (intent in sessionStorage, survives OAuth reload)                                                                                                                    |
| D3 wiring    | Event links open without sign-in. Vote, propose, comment, create ask for identity and continue after sign-in. Stale intents are dropped. OAuth returns to the page the user was on (K-16) |
| T2.3         | Routes `/mine`, `/new` (draft in sessionStorage, discard confirm), `/join`, not-found. Create modal and Lounge room-code box removed; the sign-in dialog stays (identity guard)           |
| Delete       | Delete event uses ConfirmDialog (safe button focused, clear consequence)                                                                                                                  |
| Known issues | K-1…K-13, K-15, K-16 fixed (see `known-issues.md`); K-14 partly fixed on the server (valid dates only, free text kept); S-2 fixed (PIN stored encrypted)                                  |

Checks at the last commit: lint 0 errors, `tsc` clean, Prettier clean, 94 unit tests, 36 E2E tests, axe 0 serious/critical on 5 screens × 2 viewports, build OK, no undefined Tailwind classes.

## Hygiene `H-1` (done)

Unused `firebase` package, `src/firebase.ts` and `firebase.json` removed; package renamed to `beer-voter`; `npm audit fix` plus `express` 4.22.3: `npm audit` reports 0 vulnerabilities. Gates: lint, `tsc`, Prettier, 153 unit tests, 56 E2E tests, `ui:audit` at baseline, build OK, `npm ci --omit=dev --ignore-scripts` + `tsx --version` OK.

## M4 and M5 (done)

| Task | Result                                                                                                                                                                                                                                                                                 |
| :--- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-2  | One loader hook, `useEventLoader`, with `status: 'loading' \| 'ready' \| 'not-found' \| 'error'` replaces the duplicate fetch code in `App.tsx`. 404 shows a not-found page with a link back to the Lounge; other failures show an inline error with Retry; PIN 403 keeps the PIN step |
| T4.1 | State matrix covered per screen, one commit each: Event page (error, retry, offline banner with queued-actions note), Lounge and Kèo Của Tôi (`useEventList`, Skeleton, inline retry, offline banner), Join (submit disabled + hint offline), Create (offline test added)              |
| T4.2 | Responsive pass at 360 / 480 / 768 / 1024: E2E `responsive.spec.ts` checks no horizontal overflow on 6 routes and the nav dock fits its pill; dock padding tightened under 400 px                                                                                                      |
| T5.1 | `App.css` 2063 → 273 lines (only rules whose classes are still used; base styles and keyframes in `index.css` kept). Before/after screenshots at 390 and 1280 px match apart from random user names. `prefers-reduced-motion` turns off bubbles, pulse, bounce and rock, with tests    |
| T5.2 | New screenshots in `baseline/after-m5/` (axe: 0 serious/critical on 5 screens × 2 viewports); `appCssLines` baseline lowered to 273                                                                                                                                                    |

## Final counts (spec 003 complete)

Lint 0 errors, `tsc` clean, Prettier clean, 209 unit tests, 86 E2E tests, `ui:audit`: alerts 0, raw buttons 0, language ternaries 0, hex colours 0, inline styles 0, `App.css` 273 lines. No undefined Tailwind classes. Build OK.

## Not done

| Item               | Note                                                                                          |
| :----------------- | :-------------------------------------------------------------------------------------------- |
| K-14               | Stays partial: server rejects invalid dates, free-text times are still accepted on purpose    |
| Primitive showcase | No standalone showcase page; primitives are verified by unit tests and in use on real screens |
| Gate M5            | Final review by the user, then deploy with `./scripts/deploy-cloudrun.sh`                     |
