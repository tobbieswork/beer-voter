# PRD: UI/UX Standardization (`003-ui-ux-standardization`)

**Status**: Pending Review (Gate 1)
**Author**: PM Persona / User
**Input**: Code audit of `src/` on 2026-12-22 (commit `58afe5e`), WCAG contrast check of Craft Pollen tokens, user decisions on 2026-12-22.

---

## 1. Problem Statement

- **User problem**: BeerVote works, but small things break trust: browser `alert()` pop-ups, buttons that look and behave differently per screen, text that is translated in some places and not others, and steps that are lost when the user presses Back or reloads (create event, join, PIN are stacked modals).
- **Developer/agent problem**: Two styling systems live side by side (`src/App.css` 2104 lines with 163 custom classes, plus Tailwind utilities), and docs disagree (`AGENTS.md` says dark glassmorphism, `design.md` says light Craft Pollen). Nothing automated stops new drift, so every change can re-introduce the same bugs.
- **Personas**: Host (Chủ Kèo), guest who opens a shared link (Dân Nhậu), contributors (human or AI agent).
- **Value**: Every screen follows one rulebook, every core flow is tested end to end on phone and desktop, and drift is blocked by lint and tests instead of by review.

### 1.1 Audit baseline (counts in `src/`, commit `58afe5e`)

| Metric                                      |                    Now |                                                       Target |
| :------------------------------------------ | ---------------------: | -----------------------------------------------------------: |
| `alert()` / `confirm()` calls               |                      4 |                                                            0 |
| Raw `<button>` outside `src/components/ui/` |                     38 |                                                            0 |
| `i18n.language === 'en' ? … : …` ternaries  |                    144 |                                                            0 |
| Hard-coded hex colours in `.tsx`            |                     20 |                                                            0 |
| Inline `style={{…}}`                        |                      5 |            0 (except computed values such as progress width) |
| `src/App.css` lines                         |                   2104 |                                 ≤ 300 (base, keyframes only) |
| Routes                                      | 2 (`/`, `/events/:id`) | 5 + not-found (`/`, `/mine`, `/new`, `/join`, `/events/:id`) |
| End-to-end flow tests                       |                      0 |                                        5 flows × 2 viewports |

### 1.2 Contrast findings (WCAG 2.1 AA: 4.5:1 for text, 3:1 for UI boundaries)

| Pair                                                            |              Ratio | Result            |
| :-------------------------------------------------------------- | -----------------: | :---------------- |
| White text on primary `#B86200` (main CTA)                      |               4.39 | Fails             |
| Primary `#B86200` text on card `#FEEAE1`                        |               3.78 | Fails             |
| Muted `#887365` text on card `#FEEAE1`                          |               3.86 | Fails             |
| Outline-variant `#DBC2B1` as input border on canvas             |               1.62 | Fails (needs 3:1) |
| Leftover dark-theme `--color-green-light #4ade80` on canvas     |               1.66 | Fails             |
| Secondary `#554337`, success `#2E6C38`, error `#BA1A1A` on card | 8.05 / 5.45 / 5.56 | Pass              |

---

## 2. Decisions (confirmed by user, 2026-12-22)

| #   | Decision                                                                                                                                                                                          |
| :-- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | Keep the **light Craft Pollen** theme. Tokens may be tuned to fit the project's warm craft-pub style and to pass contrast.                                                                        |
| D2  | Keep **2 tabs** (Lounge, Kèo Của Tôi) in the navigation dock. More tabs later, out of scope here.                                                                                                 |
| D3  | **Viewing needs no identity.** A nickname or login is asked only when the user acts (vote, propose option, comment, create event). After sign-in the action they started continues automatically. |
| D4  | Direction A: standardize on the current base (not a full redesign). If the flow map in M0 shows the create or join flow is broken by design, only those flows are redesigned.                     |

Note on D3: the **party PIN** stays required before viewing a PIN-protected event. The server enforces it on `GET /api/events/:id` and on `JOIN_EVENT`, so this is a security rule, not an identity rule.

---

## 3. Scope

### In scope (milestones, each gated by user review)

| Milestone                           | Deliverable                                                                                                                                                                                               |
| :---------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **M0: Rules & guards**              | Flow map + state matrix approved. `design.md` is the one rulebook; `AGENTS.md` and `docs/GOLDEN_RULES.md` point to it. Token fixes for contrast. Lint rules that block drift. Playwright + axe harness.   |
| **M1: Primitives**                  | Missing shared components: TextField, ConfirmDialog, Toast (queue + `aria-live`), EmptyState, Skeleton, IconButton, Sheet. Uniform hover / focus / disabled / loading states.                             |
| **M2: Routes & identity-on-action** | `/new` page for create event, `/join` page for PIN or room code. Anonymous viewing. One `requireIdentity(action)` guard that opens sign-in and resumes the action. Back and reload keep the user's place. |
| **M3: Screen migration**            | Dashboard, EventDetail sections, CreateEvent, BillSplitter, Header moved onto primitives and `t()`. Zero `alert`, raw `<button>`, hex, i18n ternaries.                                                    |
| **M4: States & resilience**         | Every screen implements its rows of the state matrix: loading, empty, error, offline / reconnecting, locked, PIN-required, not-found. Responsive check at 360, 480, 768, 1024 px.                         |
| **M5: Cleanup & proof**             | `App.css` down to base + keyframes. 5 E2E flows green on phone and desktop. Visual snapshots stored. Docs updated.                                                                                        |

### Out of scope

- New features or tabs (Quán Ngon, Hồ Sơ).
- Dark theme.
- Backend changes, except small ones needed for anonymous viewing (to be confirmed in M2, see tech spec §5).
- Replacing the WebSocket protocol.

---

## 4. User Stories & Acceptance Criteria

### US-1: One rulebook, enforced

- `design.md` lists every token, type scale, spacing step, radius and the state table for each primitive.
- `npm run lint` fails on: `alert`/`confirm`, raw `<button>` outside `src/components/ui/`, hex colours in `.tsx`, `i18n.language ===` comparisons.
- All text/background token pairs used in the app reach 4.5:1; input borders and focus rings reach 3:1.

### US-2: A guest can look before committing

- Opening `/events/:id` without a nickname shows the event (after PIN if it has one). No sign-in modal on load.
- Pressing Vote, Add option, Comment or Create event without identity opens the sign-in sheet. After sign-in, the started action runs once, without a second tap.
- Closing the sign-in sheet cancels the action and leaves the screen unchanged.

### US-3: Flows survive Back and reload

- Create event lives at `/new`; reload keeps the user on the form (draft kept in `sessionStorage`); Back returns to where they came from.
- Join by PIN / room code lives at `/join`; a wrong code shows an inline error, never an `alert`.
- After creating an event the user lands on `/events/:id` with a share step (link + QR) shown once.

### US-4: No surprise UI

- Every error, success and warning uses Toast or inline messages. Toasts queue instead of overwriting each other.
- Destructive actions (delete event, unlock) use ConfirmDialog with a clear title, the consequence, and a red confirm button.
- Every async button shows a loading state and cannot be double-submitted.

### US-5: Every state is designed

- Each screen in the state matrix (tech spec §3) has a defined look for each applicable state, verified by an E2E or component test.
- When the WebSocket is reconnecting, the event screen shows a small "Đang kết nối lại…" banner; actions are queued, not lost.

### US-6: Proven on real flows

- Playwright runs F1–F5 (tech spec §2) at 390×844 (phone) and 1280×800 (desktop) against a local server with `db.json`.
- axe reports 0 serious or critical issues on Dashboard, Create, Join, Event (voting), Event (locked).
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests and E2E.

---

## 5. Success Metrics

- All targets in §1.1 met, measured by a script in CI (`scripts/ui-audit.mjs (`npm run ui:audit`)`).
- 0 failing contrast pairs from §1.2.
- 0 console errors during the 5 E2E flows.

## 6. Risks

| Risk                                                             | Mitigation                                                             |
| :--------------------------------------------------------------- | :--------------------------------------------------------------------- |
| Anonymous viewing may need server changes (WS join without user) | Verify first thing in M2; if needed, keep the change read-only.        |
| Big migration breaks behaviour                                   | Characterization E2E tests written in M0 before any screen is touched. |
| Token tweaks change the look the user liked                      | Show before/after screenshots at the M0 gate.                          |
