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

Words exist to help people understand and use the app. Treat copy as design content, with the same care as spacing and colour.

### 3.1 Mechanics

- Vietnamese first, English second. All UI strings live in `src/locales/vi.json` and `en.json` and are read with `t()`. No `i18n.language === 'en' ? … : …` in components (lint).
- `aria-label`s, `alt` text, toasts and error messages are translated too.

### 3.2 Vocabulary: one name per thing, one verb per action

| Concept | Use                              | Do not use                                       |
| :------ | :------------------------------- | :----------------------------------------------- |
| Event   | **Kèo**                          | Tiệc, Sòng, Buổi tiệc (in controls and messages) |
| Host    | **Chủ Kèo**                      | Chủ sòng, Người tạo, Admin                       |
| Lock    | **Chốt kèo**                     | Khóa, Chốt tiệc, Finalize                        |
| Propose | **Đề xuất**                      | Thêm, Gợi ý                                      |
| Vote    | **Bình chọn** (button: **Vote**) | Upvote, +1                                       |
| Sign in | **Đăng nhập**                    | Vào Sòng, Tham gia (for the identity step)       |

An action keeps its name through the whole flow. The button, the confirmation and the result use the same verb:

| Button        | Confirm dialog | Result toast / banner         |
| :------------ | :------------- | :---------------------------- |
| Chốt kèo      | Chốt kèo này?  | Đã chốt kèo                   |
| Mở lại kèo    | Mở lại kèo?    | Đã mở lại kèo                 |
| Xoá kèo       | Xoá kèo này?   | Đã xoá kèo                    |
| Đề xuất       | —              | Đã thêm đề xuất               |
| Gửi bình luận | —              | (comment appears in the list) |

### 3.3 Rules

- **Write from the user's side.** Name things by what people recognise, not how the system works: "Đăng nhập thiết bị khác", not "Device link"; "Mã phòng", not "Event ID".
- **Buttons say exactly what happens.** Verb first, sentence case: "Tạo kèo", "Chốt kèo", "Lưu thay đổi". Never "OK", "Submit", "Xác nhận" alone when a specific verb exists.
- **Errors: what happened + what to do.** No apology, no vagueness, no blame. "Sai mã PIN. Kiểm tra lại với Chủ Kèo." not "Có lỗi xảy ra!". Network errors name the next step: "Mất kết nối. Đang thử lại…" plus a "Thử lại" action when retry is manual.
- **Empty states invite the next action.** Say what is missing and offer the action: "Chưa có đề xuất địa điểm nào. Thêm quán đầu tiên." with the input or button right there.
- **Sentence case everywhere** for headings, labels and buttons. Uppercase is only for short status badges (Micro style, §1.2), never for section labels or whole sentences; uppercase makes Vietnamese diacritics harder to read.
- **One job per text element.** Cut filler and repeated hints. A label does not repeat the placeholder; a hint does not repeat the label.
- **Fun goes in content, not in controls.** Witty copy belongs in presets, slogans, the countdown and empty-state flavour. Buttons, form labels, errors and confirmations stay plain and predictable.
- **Do not bake symbols into text.** Arrows, emoji and "•" separators are not part of a label string. Use an icon slot (`rightIcon`, `aria-hidden`) so the accessible name stays clean ("Vào kèo", not "Vào →").
- **Numbers carry their unit**, singular and plural handled by i18n (`{{count}}`): "1 phiếu", "3 phiếu", never "3 vote(s)".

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

## 6. Review checklist (anti-template)

Run this on every UI change before review, using screenshots at 390 px and 1280 px. Each item is a question, not a ban: keep the pattern when the content really needs it, and say why in the PR. Items marked **(our)** are patterns that exist in the app today and are cleaned up during spec 003 M3.

**Copy**

- [ ] Every button names its action with a verb, and the same verb appears in its confirm dialog and result message (§3.2).
- [ ] Every error says what happened and what to do next; none says only "Có lỗi xảy ra".
- [ ] Every empty state names what is missing and offers the next action.
- [ ] No arrow, emoji or "•" baked into a control's text (**our**: "Vào →", "Vào Vote Ngay").
- [ ] Labels are sentence case; uppercase only on short status badges (**our**: "TÊN BUỔI TIỆC", "TỔNG TIỆC TÙNG").
- [ ] No label above content that only repeats what the content already says.

**Structure**

- [ ] Numbered markers (1, 2, 3…) only where the content is a real sequence. The create-form steps are; stat tiles are not.
- [ ] Borders, dividers and eyebrows carry information (grouping, status, hierarchy), not decoration.
- [ ] Hierarchy is visible: the main content of a screen does not use the same card, radius and shadow as every secondary block (**our**: Lounge stat tiles and event cards look alike).
- [ ] Meta text uses real structure (separate elements, icons with labels) instead of strings joined with "•" (**our**: "0 vote • 0 chat").

**Motion and decoration**

- [ ] Motion answers a user action (open, expand, confirm) or marks one deliberate moment; no fade-in on every card or section.
- [ ] Decorative motion (`BeerBubbles`, rock, pulse) stops under `prefers-reduced-motion` (**our**: not yet).
- [ ] One memorable element per screen at most; everything around it stays calm. Candidate for BeerVote: the "Chốt kèo" countdown.

**Quality floor** (also enforced by lint, `ui:audit` and E2E)

- [ ] Tokens only, no hex; contrast passes (§1.1).
- [ ] Visible focus on every control; touch targets ≥ 44 px.
- [ ] Works at 360, 390, 768 and 1280 px; nothing clipped or wrapping awkwardly.
- [ ] Screenshots reviewed by eye before the change is called done.

**CSS**

- [ ] No new rules in `src/App.css`. Its unlayered rules override Tailwind utilities, so a class in `.tsx` can silently do nothing; prefer Tailwind and primitives.

## 7. Stitch

When generating mockups in Stitch, paste §1 tokens, §2 rules and §3 copy rules into the prompt, then check the result against §6. Stitch output is a proposal; this file decides.
