# Progress (2026-12-22)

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

## Not done yet

| Task               | Note                                                                                                                                                                                                                                                         |
| :----------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Pre-M3 fixes       | Security, route & repo hygiene handoff in [`review-findings.md`](./review-findings.md) (`H-1`–`H-3`, `A-2`; `S-3`–`S-6` and `A-1` fixed in `fix/server-security-audit`; `K-17` fixed dfa78d2, `K-18` fixed e5a432b in `fix/legacy-link-and-google-fallback`) |
| M3                 | Screen migration: 33 raw `<button>`, 134 `i18n.language` ternaries, 22 hex colours, 5 inline styles                                                                                                                                                          |
| M4                 | State matrix (loading / empty / error / offline banners per screen)                                                                                                                                                                                          |
| M5                 | `App.css` 2063 → ≤ 300 lines, visual snapshots, final docs                                                                                                                                                                                                   |
| Primitive showcase | No standalone showcase page; primitives are verified by unit tests and in use on real screens                                                                                                                                                                |
