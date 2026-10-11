# Technical Specification: Design System Refactor — Milestone 1 (Foundation)

**PRD Reference**: [docs/specs/002-design-system-refactor/prd.md](./prd.md)  
**Status**: Pending Review (Gate 2)  
**Milestone Focus**: M1 (Documentation Alignment, Quality Gates, Shared Primitives)  
**Author**: Principal Systems Architect Persona

---

## 1. Architectural Context & Objectives

Milestone 1 establishes the rock-solid design foundation for the app-wide refactor without introducing breaking changes to existing features:

1. **Documentation Alignment**: Update `docs/GOLDEN_RULES.md` and `README.md` to establish `design.md` and Craft Pollen (Material Design 3 with Tailwind v4 `@theme` tokens) as the single source of truth.
2. **Quality Gate Hygiene**: Run `npm run format` to clear all 10 Prettier style warnings across repository files.
3. **Design System Primitives (`src/components/ui/`)**: Create 5 foundational, token-only UI primitives (`Button`, `Card`, `Modal`, `Badge`, `Chip`) with full accessibility (`aria-*`, Esc key listeners, focus styling).
4. **Verification Test Suite**: Build automated unit tests in `tests/components/ui/` verifying that all primitives render correctly and respect accessibility contracts.

---

## 2. Interface Contracts & Component Architecture

### 2.1 `Button.tsx`

```typescript
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'danger' | 'outline-danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}
```

- **Styling Rules**:
  - `primary`: Uses `bg-gold hover:bg-gold-hover text-white shadow-gold rounded-full font-bold`.
  - `secondary`: Uses `bg-bg-card hover:bg-bg-card-hover text-text-primary border border-glass rounded-full font-semibold`.
  - `success`: Uses `bg-green text-white rounded-full font-bold shadow-sm`.
  - `danger`: Uses `bg-red text-white rounded-full font-bold shadow-sm`.
  - `outline-danger`: Uses `border border-[rgba(186,26,26,0.25)] text-red bg-[rgba(186,26,26,0.08)] hover:bg-[rgba(186,26,26,0.16)] rounded-full`.
  - `ghost`: Transparent background, hover background `bg-glass-hover`.

### 2.2 `Card.tsx`

```typescript
export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  elevation?: 'flat' | 'low' | 'default' | 'high';
  isInteractive?: boolean;
  isLocked?: boolean;
}
```

- **Styling Rules**:
  - Rounded `24px` (`rounded-[24px]` / `rounded-glass-lg`), border `border-glass`.
  - `default`: `bg-bg-card` with `shadow-glass`.
  - `low`: `bg-bg-secondary`.
  - `high`: `bg-bg-card-hover`.
  - `isLocked`: Accented border `border-[rgba(46,108,56,0.4)]` with subtle green glow.
  - `isInteractive`: Adds `-translate-y-1` transition and elevated hover shadow.

### 2.3 `Modal.tsx`

```typescript
export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  ariaLabel?: string;
}
```

- **Accessibility & UX**:
  - Backdrop blur with `bg-[rgba(35,25,20,0.5)]`.
  - Dialog card `bg-bg-card border border-glass-active rounded-[24px]`.
  - `role="dialog"`, `aria-modal="true"`.
  - Listens to `keydown` for `Escape` to close.
  - Close button in top-right with accessible `aria-label`.

### 2.4 `Badge.tsx`

```typescript
export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'primary'
    | 'secondary'
    | 'voting'
    | 'locked'
    | 'admin'
    | 'guest'
    | 'google'
    | 'neutral';
  pulse?: boolean;
  icon?: React.ReactNode;
}
```

- **Styling Rules**:
  - `voting`: Amber pulse badge with glowing dot indicator.
  - `locked`: Confirmed green lock badge.
  - `admin`, `guest`, `google`: Crisp role identifiers matching Craft Pollen guidelines.

### 2.5 `Chip.tsx`

```typescript
export interface ChipProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
  icon?: React.ReactNode;
  count?: number;
}
```

- **Styling Rules**:
  - Rounded pill shape (`rounded-full`), `px-3 py-1.5 text-xs font-semibold`.
  - `selected`: `bg-gold text-white shadow-sm`.
  - Default: `bg-bg-card border border-glass text-text-secondary hover:border-glass-active`.

---

## 3. Documentation Alignment Specifications

### Changes to `docs/GOLDEN_RULES.md`

- **Rule 2.2**: Update from _"No CSS frameworks, do NOT add Tailwind"_ to:
  _"Tailwind CSS v4 & Craft Pollen Design System: All styling must strictly utilize Craft Pollen design tokens defined in `src/index.css` via `@theme` utilities (`bg-bg-primary`, `bg-gold`, `text-text-primary`, `border-glass`) and shared UI primitives in `src/components/ui/`. Never introduce raw hardcoded hex codes or arbitrary palette classes in TSX."_

### Changes to `README.md`

- Update section 1 to describe the official **Craft Pollen (Material Design 3)** aesthetic, soft amber/cream tones, and modern M3 pill architecture.

---

## 4. Sequential Atomic Task Breakdown (Milestone 1)

- [x] **Task 1: Prettier & Quality Gate Cleanup**
  - **Action**: Run `npm run format` across the codebase to resolve all 10 formatting warnings.
  - **Verification**: `npm run format:check` outputs clean with zero warnings.

- [x] **Task 2: Align GOLDEN_RULES.md and README.md**
  - **Action**: Update Rule 2.2 in `docs/GOLDEN_RULES.md` and update `README.md` to officially anchor Craft Pollen + Tailwind v4 tokens.
  - **Verification**: Documentation inspection and link validity.

- [x] **Task 3: Unit Tests for Primitives (TDD Red Step)**
  - **Action**: Create test suites `tests/components/ui/Button.test.tsx`, `tests/components/ui/Card.test.tsx`, `tests/components/ui/Modal.test.tsx`, `tests/components/ui/Badge.test.tsx`, and `tests/components/ui/Chip.test.tsx`.
  - **Verification**: Run `npx vitest run tests/components/ui` (tests fail until components are implemented).

- [x] **Task 4: Implement Primitives (`src/components/ui/`)**
  - **Action**: Implement `Button.tsx`, `Card.tsx`, `Modal.tsx`, `Badge.tsx`, `Chip.tsx`, and `index.ts`.
  - **Verification**: `npx vitest run tests/components/ui` passes 100%.

- [x] **Task 5: Full Quality Protocol Verification (M1 Sign-off)**
  - **Action**: Execute strict GOLDEN_RULES verification protocol:
    1. `npm run lint` (0 errors, 0 warnings)
    2. `npx tsc --noEmit` (0 type errors)
    3. `npm run format:check` (100% formatted)
    4. `npm test` (all tests pass)
    5. `npm run build` (production build passes cleanly)
  - **Verification**: All commands exit with code 0.

---

## 5. Sequential Atomic Task Breakdown (Milestone 2: Token Migration)

- [x] **Task 1: Restyle BillSplitterModal to Craft Pollen**
  - **Action**: Convert `src/components/BillSplitterModal.tsx` from dark `stone-900/950` classes to `<Modal>`, `<Card>`, `<Button>`, `<Chip>`, and Craft Pollen tokens (`bg-surface`, `bg-surface-container`, `text-on-surface`, `text-gold`, `border-outline-variant`).
  - **Verification**: Unit tests in `tests/components/BillSplitterModal.test.tsx` pass 100%. 0 raw palette classes remaining in the file.

- [x] **Task 2: Migrate Core Modals and Navigation onto Primitives**
  - **Action**: Migrate `Header.tsx` (using `<Modal>` for QR and info modals, `<Button>`, remove inline styles), `PartyPinModal.tsx` (using `<Modal>`, `<Button>`), and `Countdown.tsx` (using `<Card>`).
  - **Verification**: Visual inspection, clean lint, zero warnings.

- [x] **Task 3: Migrate Dashboard and Initial EventDetail Tokens**
  - **Action**: Replace hardcoded styles and raw classes in `Dashboard.tsx` with `<Card>`, `<Button>`, `<Badge>`. Remove raw hex colors in `EventDetail.tsx` (`bg-[#fed3c8]`, `bg-[#feeae1]`, `text-[#77574e]`, etc.) replacing with theme tokens.
  - **Verification**: Token audit script shows reduction of raw palette classes from 120 down to 15.

- [x] **Task 4: Full Quality Protocol Verification (M2 Sign-off)**
  - **Action**: Run lint, tsc, format:check, test, build.
  - **Verification**: 0 errors, 0 warnings, 27 tests passing, build succeeds in < 2s.

---

## 6. Sequential Atomic Task Breakdown (Milestone 3: Decomposition & App.css Slimming)

- [x] **Task 1: Characterization Tests for EventDetail & GuestJoinModal**
  - **Action**: Write characterization tests simulating key interactions (voting, commenting, locking/unlocking, guest join validation) to ensure zero regression before decomposition.
  - **Verification**: Characterization tests pass before any file splitting.

- [x] **Task 2: Decompose EventDetail.tsx (1,394 lines -> <= 400 lines each)**
  - **Action**: Extract cohesive sub-components into `src/components/event/`:
    - `EventHeader.tsx`: Event title, date, location, countdown, and host controls.
    - `EventLockedBanner.tsx`: Winner showcase, celebration visuals, and Bill Splitter trigger.
    - `EventVotingSection.tsx`: Options list, voting buttons, vote counts, add option form.
    - `EventCommentFeed.tsx`: Real-time chat feed, comment input, and user avatars.
  - **Verification**: `EventDetail.tsx` and all child components are under 400 lines each. All tests pass.

- [x] **Task 3: Decompose GuestJoinModal.tsx (768 lines -> <= 400 lines each)**
  - **Action**: Refactor `GuestJoinModal.tsx` to use `<Modal>`, extracting sub-panels (`GuestAvatarPicker.tsx`, `GuestPinEntry.tsx`).
  - **Verification**: `GuestJoinModal.tsx` <= 400 lines. All tests pass.

- [x] **Task 4: Audit & Prune App.css**
  - **Action**: Audit 2,236 lines of `src/App.css`. Remove dead rules duplicated by Tailwind v4 tokens or deleted components.
  - **Verification**: CSS bundle size reduction, zero visual regression.

- [x] **Task 5: Full Quality Protocol Verification (M3 Sign-off)**
  - **Action**: Run lint, tsc, format:check, test, build.
  - **Verification**: 0 errors, 0 warnings, build succeeds, all characterization tests pass.

---

## 7. Sequential Atomic Task Breakdown (Milestone 4: Navigation Dock & Honest Pub Meter)

- [x] **Task 1: Implement Bottom Navigation Dock**
  - **Action**: Create `src/components/NavigationDock.tsx` with tabs: "Lounge" (all events) and "Kèo Của Tôi" (events where user is creator or participant).
  - **Verification**: Clicking tabs filters the events list reliably.

- [x] **Task 2: Implement Honest Pub Meter**
  - **Action**: Replace fictitious stats and hardcoded "Diamond" tier in `Dashboard.tsx` with true computed metrics:
    - Events hosted count
    - Events joined count
    - Votes cast count
    - Dynamic tier badge based on true engagement formula.
  - **Verification**: Unit tests verify computation logic and correct tier thresholds.

- [x] **Task 3: Final Quality Protocol Verification (Full Release Sign-off)**
  - **Action**: Run full 5-step verification protocol.
  - **Verification**: 100% clean check, deployable state.
