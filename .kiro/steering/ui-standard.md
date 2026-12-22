---
inclusion: fileMatch
fileMatchPattern: '{src/**/*.tsx,src/**/*.css,design.md,docs/specs/003-ui-ux-standardization/**}'
---

# UI standard (Craft Pollen)

Rulebook: [design.md](../../design.md). Spec and status: `docs/specs/003-ui-ux-standardization/` (`prd.md`, `tech-spec.md`, `progress.md`, `known-issues.md`). Read `design.md` before any UI change.

## Rules that are checked

- Light Craft Pollen theme only. Tokens are defined once in `src/index.css`; use the Tailwind class (`bg-gold`, `text-gold-text`, `text-text-muted`, `border-input`) or `var(--…)`. No hex colours or raw Tailwind palettes (`amber-500`, `gray-*`) in components.
- Amber **text** is always `text-gold-text`; `bg-gold` is for fills with white text. Contrast: text 4.5:1, meaningful borders and icons 3:1. axe runs in E2E.
- Use the primitives in `src/components/ui/` (`Button`, `TextField`, `PinField`, `Modal`, `ConfirmDialog`, `Sheet`, `Toast`, `EmptyState`, `Skeleton`, `Banner`, `IconButton`). No raw `<button>` outside `ui/`, no `alert`/`confirm` (use `ConfirmDialog` and the toast), no new rules in `src/App.css`.
- Text goes through `t()`; no `i18n.language === 'en' ? … : …` ternaries. Add keys to both `src/locales/vi.json` and `en.json`.
- Phone first (390 px), breakpoints 360 / 480 / 768 / 1024, touch targets 44×44 px, iOS safe-area insets. Decorative motion respects `prefers-reduced-motion`.
- Every form field has a visible label and an error text tied by `aria-describedby` (`TextField` does this). Icon-only buttons need an `aria-label`.
- Dialogs: one at a time, focus trapped and returned, rendered in a portal. Never open the sign-in dialog on top of the PIN dialog.

## Flow rules (spec 003)

- Viewing is free: events open without sign-in. Vote, propose, comment and create ask for an identity through `useRequireIdentity`, then continue the action once.
- Routes: `/` Lounge, `/mine`, `/new` (draft kept in sessionStorage, discard asks "Bỏ bản nháp?"), `/join`, `/events/:id` (PIN step inline), `*` not found. Links for navigation, buttons for actions.
- Each screen covers loading (Skeleton), empty (EmptyState with the next step), error (inline retry) and offline (Banner). See the state matrix in `tech-spec.md` §3.
- Copy: Vietnamese first, warm and short, say what happened and what to do next. See `design.md` writing rules.

## Checks before a UI commit

`npm run lint`, `npx tsc --noEmit`, `npm run format:check`, `npx vitest run`, `npm run ui:audit` (counts must not rise; lower `scripts/ui-audit-baseline.json` when they fall), `npm run e2e`. For a visible change, look at the page at 390 px and 1280 px.
