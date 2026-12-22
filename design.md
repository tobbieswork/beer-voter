# BeerVote Design Rulebook (Craft Pollen)

This file is the **single source of truth** for BeerVote UI. Code, `AGENTS.md`, `docs/GOLDEN_RULES.md` and Stitch prompts follow it. When this file and the code disagree, fix the code or update this file in the same commit.

- Theme: **Craft Pollen**, light only. Warm cream canvas, amber primary, rounded pill shapes. No dark theme.
- Tone: warm, witty, Vietnamese drinking culture ("Kèo Nhậu Tới Bến"). Fun lives in copy and illustration, never in broken or surprising UI.
- Scope and roadmap: [docs/specs/003-ui-ux-standardization](docs/specs/003-ui-ux-standardization/prd.md).

---

## 1. Tokens

Defined once in `src/index.css` (`:root` + Tailwind `@theme`). Use the Tailwind class or `var(--…)`. Never a hex in `.tsx` (lint warns, will error).

### 1.1 Colour

| Role              | CSS var               | Tailwind              | Value     | Use                                                 |
| :---------------- | :-------------------- | :-------------------- | :-------- | :-------------------------------------------------- |
| Canvas            | `--bg-primary`        | `bg-bg-primary`       | `#FFF8F6` | Page background                                     |
| Container low     | `--bg-secondary`      | `bg-bg-secondary`     | `#FFF1EB` | Section wells, list groups                          |
| Card              | `--bg-card`           | `bg-bg-card`          | `#FEEAE1` | Cards, dialogs, sheets                              |
| Card hover / high | `--bg-card-hover`     | `bg-bg-card-hover`    | `#F8E4DC` | Hover, pressed wells                                |
| Input fill        | `--bg-input`          | `bg-white`            | `#FFFFFF` | Text fields                                         |
| Primary fill      | `--accent-gold`       | `bg-gold`             | `#A35700` | Primary buttons, active chips, focus border         |
| Primary hover     | `--accent-gold-hover` | `bg-gold-hover`       | `#8E4A00` | Hover / pressed on primary                          |
| Primary as text   | `--accent-gold-text`  | `text-gold-text`      | `#8E4A00` | Links, active tab label, amber headings, badge text |
| Text              | `--text-primary`      | `text-text-primary`   | `#231914` | Titles, body                                        |
| Text secondary    | `--text-secondary`    | `text-text-secondary` | `#554337` | Supporting text, labels                             |
| Text muted        | `--text-muted`        | `text-text-muted`     | `#73604F` | Hints, metadata, placeholders                       |
| Input border      | `--border-input`      | `border-input`        | `#887365` | Text fields, PIN digits, checkboxes                 |
| Decorative border | `--border-glass`      | `border-glass`        | `#DBC2B1` | Card outlines, dividers (never the only cue)        |
| Success           | `--accent-green`      | `text-green`          | `#2E6C38` | Confirmed, live                                     |
| Error / danger    | `--accent-red`        | `text-red`            | `#BA1A1A` | Errors, destructive buttons, locked badge           |

Rules:

- **Contrast**: text ≥ 4.5:1 on its background; input borders, focus rings and icons that carry meaning ≥ 3:1. The values above pass on every surface in the table; a new pair must be checked before use (`axe` runs in E2E).
- **Primary fill vs primary text**: `bg-gold` with white text for buttons. For amber _text_ always use `text-gold-text`, because `#A35700` text drops below 4.5:1 on darker cards.
- Do not use raw Tailwind palettes (`amber-500`, `stone-*`, `gray-*`) in components.

### 1.2 Type

Font: `Outfit` (300–800), fallback `Inter`, system UI.

| Style    | Size / weight                              | Use                     |
| :------- | :----------------------------------------- | :---------------------- |
| Display  | 32–40 px / 800, tracking -0.02em           | Page hero               |
| Headline | 22–26 px / 700                             | Section and page titles |
| Title    | 18–20 px / 600                             | Card titles             |
| Body     | 15–16 px / 400–500                         | Main text, options      |
| Label    | 13–14 px / 500                             | Form labels, metadata   |
| Micro    | 11–12 px / 700, uppercase, tracking 0.04em | Badges, counters        |

Minimum body size on phone is 15 px. Inputs are ≥ 16 px so iOS does not zoom.

### 1.3 Space, size, shape

- Spacing steps (px): 4, 8, 12, 16, 24, 32, 48. Page padding 16 phone, 24 from 768 px.
- Touch targets ≥ 44 × 44 px, including icon buttons and vote buttons.
- Radius: pill (`rounded-full`) for buttons, chips, inputs, search; 24 px for cards, dialogs, sheets; 12 px for small wells.
- Elevation: flat canvas, card = border + `shadow-glass`, floating (dock, sheet) = `shadow-gold`.
- Breakpoints: 360, 480, 768, 1024 px. Layout is phone-first.

### 1.4 Motion

- UI transitions 150–200 ms ease-out. Nothing that blocks input.
- Decorative motion (`BeerBubbles`, rock, pulse) stops under `prefers-reduced-motion: reduce`.

### 1.5 Focus

One focus style everywhere: `2px solid var(--accent-gold-text)` outline, 2 px offset, on `:focus-visible`. Never remove the outline without this replacement.

---

## 2. Components

Shared primitives live in `src/components/ui/` and are the only place allowed to render raw `<button>` (lint).

| Component                                                 | Status | Required states                                                                          |
| :-------------------------------------------------------- | :----- | :--------------------------------------------------------------------------------------- |
| Button (primary, secondary, outline, ghost, danger, link) | exists | default, hover, focus-visible, active, disabled, loading (`aria-busy`, no double submit) |
| IconButton                                                | M1     | as Button + required `aria-label`                                                        |
| Card, Badge, Chip                                         | exist  | Chip: selected / unselected, `aria-pressed`                                              |
| TextField, PinField                                       | M1     | label, hint, error (`aria-invalid`, `aria-describedby`), disabled                        |
| Modal                                                     | exists | focus trap, return focus, Esc, backdrop click; used only for short confirmations         |
| ConfirmDialog                                             | M1     | title, consequence text, cancel + confirm; destructive uses danger button                |
| Sheet                                                     | M1     | bottom sheet on phone, centred panel ≥ 768 px; sign-in, lock, bill splitter, share       |
| Toast                                                     | M1     | success / error / info, queued, `aria-live="polite"`, auto-dismiss 4 s, never blocks     |
| EmptyState, Skeleton, Banner                              | M1     | Banner: offline / reconnecting, info, warning                                            |

Rules:

- **No `alert()` / `confirm()`**. Use Toast, inline error, or ConfirmDialog.
- **No stacked modals.** At most one dialog or sheet at a time. Steps of a flow are routes, not modals.
- Every async action shows progress on the control that started it and is idempotent from the user's view.
- Icons come from `lucide-react`. Emoji are decoration in copy only, never the only label of a control.

---

## 3. Copy and language

- Vietnamese first, English second. All UI strings live in `src/locales/vi.json` and `en.json` and are read with `t()`. No `i18n.language === 'en' ? … : …` in components (lint).
- Same word for the same thing everywhere: **Kèo** (event), **Chủ Kèo** (host), **Chốt kèo** (lock), **Đề xuất** (propose), **Bình chọn / Vote**.
- Error messages say what happened and what to do next ("Sai mã PIN. Kiểm tra lại với Chủ Kèo.").
- `aria-label`s are translated too.

---

## 4. Flows and states

The five core flows (Lounge, Create, Join/PIN, Vote-Propose-Comment, Lock-Result-Bill) and the state matrix every screen must cover are defined in [tech-spec §2–3](docs/specs/003-ui-ux-standardization/tech-spec.md). Key rules:

- **Viewing needs no identity.** Ask for a nickname or login only when the user acts; after sign-in, resume the action they started.
- Party **PIN** is still required before viewing a protected event (server-enforced).
- Back and reload never lose the user's place. Drafts survive reload.
- Navigation dock has **2 tabs**: Lounge and Kèo Của Tôi.
- Each screen designs: loading, empty, error, offline/reconnecting, and where relevant locked, PIN-required, not-found.

---

## 5. Verification

- `npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npx vitest run`, `npm run ui:audit`, `npm run e2e` (Playwright phone 390×844 + desktop 1280×800, axe: 0 serious/critical as the target).
- `npm run e2e:baseline` stores screenshots for before/after review in `docs/specs/003-ui-ux-standardization/baseline/`.

## 6. Stitch

When generating mockups in Stitch, paste §1 tokens and §2 rules into the prompt. Stitch output is a proposal; this file decides.
