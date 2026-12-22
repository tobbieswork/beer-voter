# Tech Spec: UI/UX Standardization (`003-ui-ux-standardization`)

**PRD**: [prd.md](./prd.md)
**Status**: Pending Review (Gate 1)
**Base**: `main` at `58afe5e`

---

## 1. Design tokens (Craft Pollen, tuned)

Keep the palette and mood of `design.md` §2. Change only what fails contrast or is a dark-theme leftover.

| Token                                                              | Now                     | New                                                            | Why (ratio after change)                                    |
| :----------------------------------------------------------------- | :---------------------- | :------------------------------------------------------------- | :---------------------------------------------------------- |
| `--accent-gold` (primary fill, CTA)                                | `#B86200`               | `#A35700`                                                      | White text 5.36:1; still warm amber                         |
| `--accent-gold-hover`                                              | `#8E4A00`               | `#8E4A00` (keep)                                               | 6.39:1 on canvas                                            |
| New `--accent-gold-text` (primary used as text, links, active tab) | —                       | `#8E4A00`                                                      | 6.39:1 on canvas, primary `#B86200` text on card was 3.78:1 |
| `--text-muted`                                                     | `#887365`               | `#73604F`                                                      | 5.69 canvas / 5.14 card / 4.87 container-high               |
| New `--border-input` (inputs, checkbox, focus-adjacent boundaries) | uses `#DBC2B1` (1.62:1) | `#887365`                                                      | 4.27:1, meets 3:1 for UI boundaries                         |
| `--border-glass` (decorative card borders)                         | `#DBC2B1`               | keep                                                           | Decorative only, not a boundary users must see              |
| `--color-green-light`, `--color-red-light`                         | `#4ade80`, `#f87171`    | remove                                                         | Dark-theme leftovers, 1.66 and 2.64:1                       |
| Focus ring                                                         | mixed                   | `2px solid var(--accent-gold-text)` + `2px` offset, everywhere | One visible focus style                                     |

Rename the "glass" names later only if cheap; renaming is not a goal of this spec.

### Type, spacing, radius

- Type scale stays as `design.md` §2.3, expressed as Tailwind theme tokens (`text-display`, `text-headline`, `text-title`, `text-body`, `text-label`, `text-micro`). No ad-hoc `text-[17px]`.
- Spacing: 4 px base, allowed steps 4 / 8 / 12 / 16 / 24 / 32 / 48. Page padding 16 px phone, 24 px tablet+.
- Radius: pill (buttons, chips, inputs), 24 px (cards, dialogs, sheets), 12 px (small wells).
- Touch targets ≥ 44×44 px.
- Motion: 150–200 ms ease-out for UI; decorative animations (`BeerBubbles`, rock, pulse) honour `prefers-reduced-motion`.

---

## 2. Flow map (F1–F5)

`[ID]` = identity needed (nickname or Google/GitHub). `[PIN]` = party PIN token needed.

### F1 First visit (Lounge)

`/` → Lounge loads (Skeleton) → list or EmptyState with "Tạo kèo mới" → no sign-in prompt. Header shows "Đăng nhập" button.

### F2 Create event

`/` → tap "Tạo kèo mới" → `[ID]` guard → `/new` page:

1. Title (required) and optional PIN.
2. Options: time / place / beer (at least 1 total; presets as chips).
3. Submit (loading state, no double submit) → `/events/:id?created=1` → one-time share sheet (copy link, QR) → dismiss → event screen.

Draft kept in `sessionStorage` so reload keeps it. Back on `/new` with a dirty form asks with ConfirmDialog "Bỏ bản nháp?".

### F3 Open a shared link / join

- Link `/events/:id`:
  - no PIN → event screen, read-only actions visible.
  - PIN → PIN step inline on the same route (not a modal over nothing) → success → event screen.
- Lounge PIN box / `/join`: enter room code or PIN → inline error on miss → `/events/:id`.

### F4 Vote, propose, comment

On the event screen, any action → `[ID]` guard → action runs once after sign-in → optimistic highlight → server `EVENT_UPDATED` confirms. While reconnecting: banner + queued action (already in `useWebSocket` since `2dfd08b`).

### F5 Lock, result, bill

Host taps "Chốt kèo" → Sheet to pick final time/place/beer → confirm → locked banner + Countdown → Bill splitter (Sheet) → copy summary.
Unlock and Delete use ConfirmDialog. Non-hosts never see host actions.

### Identity guard

```ts
// src/hooks/useRequireIdentity.ts
requireIdentity(action: () => void): void
// có user -> chạy action ngay
// chưa có -> lưu action, mở Sign-in sheet; đăng nhập xong -> chạy action đúng 1 lần
// đóng sheet -> huỷ action
```

Replaces `triggerCreateAfterJoin` and the `setIsJoinModalOpen(true)` calls spread across `App.tsx` and `useWebSocket.ts`. Google redirect login (`ux_mode="redirect"`) reloads the page, so the pending action is stored in `sessionStorage` as a serialisable intent (`{ type: 'VOTE', eventId, optionId }`), not a closure.

---

## 3. State matrix

| Screen         |    Loading     |              Empty               |        Error        | Offline / reconnecting  |       Locked       | PIN required |       Not found       |
| :------------- | :------------: | :------------------------------: | :-----------------: | :---------------------: | :----------------: | :----------: | :-------------------: |
| Lounge         | Skeleton cards |         EmptyState + CTA         |    Inline retry     |         Banner          |         —          |      —       |           —           |
| Kèo Của Tôi    |    Skeleton    | EmptyState "Bạn chưa có kèo nào" |    Inline retry     |         Banner          |         —          |      —       |           —           |
| Create `/new`  |       —        |                —                 | Field + form errors | Submit disabled + hint  |         —          |      —       |           —           |
| Join `/join`   | Button loading |                —                 |   Inline "Sai mã"   |     Disabled + hint     |         —          |      —       |        Inline         |
| Event (voting) |    Skeleton    |   Per pillar "Chưa có đề xuất"   |    Inline retry     | Banner + queued actions |         —          |   PIN step   | Not-found page + back |
| Event (locked) |    Skeleton    |                —                 |    Inline retry     |         Banner          | Banner + Countdown |   PIN step   |    Not-found page     |
| Bill splitter  |       —        |     "Chưa có người tham gia"     |    Field errors     |            —            |         —          |      —       |           —           |

Each cell marked with content is covered by an E2E or component test in M4.

---

## 4. Primitives (`src/components/ui/`)

| Component                    |              Exists              | Work                                                                                            |
| :--------------------------- | :------------------------------: | :---------------------------------------------------------------------------------------------- |
| Button                       |                ✓                 | Add focus ring token, `loading` blocks click, `aria-busy`                                       |
| IconButton                   |                ✗                 | Required `aria-label`, 44 px target                                                             |
| Card, Badge, Chip            |                ✓                 | Token updates only                                                                              |
| Modal                        |                ✓                 | Add focus trap + return focus (a11y audit issue), used for ConfirmDialog only                   |
| ConfirmDialog                |                ✗                 | Title, consequence text, cancel + confirm (danger variant)                                      |
| Sheet                        |                ✗                 | Bottom sheet on phone, centered panel ≥ 768 px; used for sign-in, lock, bill splitter, share    |
| TextField / PinField         |                ✗                 | Label, hint, error, `aria-describedby`; PinField with per-digit `aria-label` (a11y audit issue) |
| Toast                        | partial (`toast-msg` in App.tsx) | Provider + queue, `aria-live="polite"`, types success/error/info, timers cleared                |
| EmptyState, Skeleton, Banner |                ✗                 | New                                                                                             |

Primitives are built on native elements first. Adding a headless library (e.g. Radix) is allowed only for the focus trap in Modal/Sheet if a native `<dialog>` approach fails tests.

---

## 5. Routing & server

- Routes: `/`, `/mine` (Kèo Của Tôi, replaces in-page tab state so Back works), `/new`, `/join`, `/events/:id`, `*` not-found.
- Server SPA fallback already serves `index.html` for non-API paths (`server/index.ts`), so new routes need no server change.
- **To verify at start of M2**: a WebSocket client with no `authToken` can `JOIN_EVENT` and receive `EVENT_UPDATED` (code reading says yes for non-PIN events: `server/websocket/handlers.ts` only checks PIN). Write a test that proves it before relying on it.

---

## 6. Guards (M0)

ESLint (`eslint.config.js`):

- `no-alert: error`.
- `no-restricted-syntax`:
  - `JSXOpeningElement[name.name='button']` outside `src/components/ui/**`.
  - `BinaryExpression[left.property.name='language'][operator='===']` (i18n ternary).
  - `Literal[value=/#[0-9a-fA-F]{3,8}\b/]` in `src/components/**`.
- `eslint-plugin-jsx-a11y` was planned but does not support ESLint 10 yet; axe in E2E covers it.

Rules are introduced as `warn` in M0 and switched to `error` per folder as each folder is migrated, so the build never breaks mid-way. No `eslint-disable` (GOLDEN_RULES).

`scripts/ui-audit.mjs (`npm run ui:audit`)` prints the PRD §1.1 counts; CI fails if a count goes up.

Playwright (`tests/e2e/`): starts `npm run build && npm start` on `127.0.0.1` with a seeded `db.json` copy, two projects (phone 390×844, desktop 1280×800), `@axe-core/playwright` on each screen, `toHaveScreenshot` for key states.

---

## 7. Tasks

Each task: tests first, then code; one conventional commit; lint → `npx tsc --noEmit` → format:check → vitest → (from T0.4) E2E all green.

| ID          | Task                                                                                                                                                                    | Depends    |
| :---------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------- |
| T0.1        | Playwright + axe harness, F1–F5 characterization tests of **current** behaviour                                                                                         | —          |
| T0.2        | Token changes §1 + before/after screenshots for the gate                                                                                                                | T0.1       |
| T0.3        | ESLint guards (warn) + `scripts/ui-audit.mjs (`npm run ui:audit`)` + CI step                                                                                            | —          |
| T0.4        | `design.md` rewritten as rulebook; `AGENTS.md`, `GOLDEN_RULES.md` point to it                                                                                           | T0.2       |
| **Gate M0** | User reviews flow map, state matrix, token screenshots                                                                                                                  |            |
| T1.1        | Toast provider + queue; replace `toastMsg`                                                                                                                              | T0.3       |
| T1.2        | TextField, PinField                                                                                                                                                     | T0.3       |
| T1.3        | Modal focus trap, ConfirmDialog, Sheet                                                                                                                                  | T0.3       |
| T1.4        | IconButton, EmptyState, Skeleton, Banner; Button loading/focus                                                                                                          | T0.3       |
| **Gate M1** | Primitive showcase screenshots                                                                                                                                          |            |
| T2.1        | Verify anonymous WS join (§5) with a server test                                                                                                                        | —          |
| T2.2        | `useRequireIdentity` + intent storage across Google redirect                                                                                                            | T1.3       |
| T2.3        | Routes `/mine`, `/new` (draft), `/join`, not-found; remove create/join modals                                                                                           | T2.2       |
| T2.4        | Anonymous viewing of events; PIN step inline on route                                                                                                                   | T2.1, T2.3 |
| **Gate M2** | User clicks through F2–F4 locally                                                                                                                                       |            |
| T3.1–T3.5   | Migrate Header, Dashboard, CreateEvent, EventDetail sections, BillSplitter (one commit each): primitives, `t()`, no alert/hex/raw button; rules → error for that folder | M2         |
| T4.1        | State matrix cells, one commit per screen                                                                                                                               | M3         |
| T4.2        | Responsive pass 360 / 480 / 768 / 1024                                                                                                                                  | T4.1       |
| T5.1        | Delete dead `App.css` rules (≤ 300 lines), reduced-motion                                                                                                               | T4.2       |
| T5.2        | Visual snapshots, final audit counts, docs                                                                                                                              | T5.1       |
| **Gate M5** | Final review, deploy with `./scripts/deploy-cloudrun.sh`                                                                                                                |            |
