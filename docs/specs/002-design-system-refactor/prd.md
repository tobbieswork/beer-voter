# PRD: Design System Refactor (`002-design-system-refactor`)

**Status**: Pending Review (Gate 1)
**Author**: PM Persona / User
**Input**: Design System Audit (Craft Pollen vs. GOLDEN_RULES drift, token compliance metrics)

---

## 1. Problem Statement

- **User problem**: BeerVote looks inconsistent. The new Bill Splitter modal uses a dark theme inside a light app, and EventDetail uses hardcoded colors that drift from the brand. The Pub Meter shows made-up stats ("pints = votes × 3", and every user is "Diamond").
- **Developer/agent problem**: The design docs contradict each other (`design.md` + code say light Craft Pollen with Tailwind; `GOLDEN_RULES.md` + README say dark with no Tailwind). There are no shared UI primitives, so every modal rebuilds its own shell. Styling is split across a 2,236-line `App.css` and a 1,393-line `EventDetail.tsx`.
- **Personas**: Party host (Chủ Sòng), guest (Dân Nhậu), and future contributors (human or AI agent).
- **Value**: A consistent brand, honest stats, and a codebase where new features use the design system by default.

---

## 2. Scope

### In scope (four milestones, each one gated)

| Milestone                  | Deliverable                                                                                                                                                                                                         |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **M1: Foundation**         | Make `design.md` the single source of truth. Fix `GOLDEN_RULES.md` §2.2 and `README.md`. Build shared primitives in `src/components/ui/`: `Button`, `Card`, `Modal`, `Badge`, `Chip`. Fix the 10 Prettier failures. |
| **M2: Token migration**    | Move every component onto the tokens and primitives. **Start with BillSplitterModal** (restyle it in Craft Pollen). Remove raw palette classes and hardcoded hex from TSX.                                          |
| **M3: Decomposition**      | Split `EventDetail.tsx` and `GuestJoinModal.tsx` into focused sub-components. Remove `App.css` rules that become unused. Make the four existing modals use `<Modal>`.                                               |
| **M4: New/honest screens** | Bottom nav dock with **Lounge** and **Kèo Của Tôi** tabs. A Pub Meter that shows **real per-user stats** (hosted / joined / votes cast) and a rank computed from them.                                              |

### Out of scope

- Visual redesign beyond what `design.md` specifies
- Dark mode
- "Quán Ngon" and "Hồ Sơ" dock tabs (no features exist yet)
- Backend changes, including drink tracking
- New features unrelated to the design system

---

## 3. User Stories & Acceptance Criteria

### US-1: Single design source of truth (M1)

**As a** contributor (human or AI), **I want** one consistent design spec, **so that** I don't build in the wrong theme.

```gherkin
Scenario: Docs agree with code
  Given the refactor is complete
  When a contributor reads GOLDEN_RULES.md, README.md and design.md
  Then all three describe the Craft Pollen light theme with Tailwind v4 tokens
  And GOLDEN_RULES.md links to design.md as the authoritative spec
```

### US-2: Shared primitives (M1)

```gherkin
Scenario: Primitives use tokens only
  Given src/components/ui/ contains Button, Card, Modal, Badge, Chip
  When the token-compliance check runs on src/components/ui/
  Then it finds 0 raw palette classes and 0 hardcoded hex values

Scenario: Modal accessibility
  Given a Modal is open
  When the user presses Escape or clicks the backdrop
  Then the modal closes
  And the dialog has role="dialog", aria-modal="true" and an accessible title
```

### US-3: Consistent brand across all screens (M2)

```gherkin
Scenario: Bill Splitter matches the app theme
  Given a locked event
  When the host opens "Chia Tiền & Quét VietQR"
  Then the modal uses Craft Pollen surface, primary and outline tokens
  And it contains no stone-*, neutral-* or amber-* palette classes

Scenario: App-wide token compliance
  When the token-compliance check runs on src/
  Then raw palette classes = 0 and hardcoded hex in TSX = 0
  (exception: BeerBubbles decorative gradients, if expressed as CSS variables)
```

### US-4: No behavior regression during decomposition (M3)

```gherkin
Scenario: EventDetail behaves the same after the split
  Given EventDetail has been split into sub-components
  When a user votes, proposes an option, comments, locks, unlocks and deletes an event
  Then each action calls the same handlers as before the split
  And characterization tests written before the split still pass

Scenario: Component size budget
  Then no file in src/components/ exceeds 400 lines
```

### US-5: Navigation dock (M4)

```gherkin
Scenario: Switching to My Events
  Given a user who hosted 1 event and visited 2 others
  When they tap "Kèo Của Tôi" in the bottom dock
  Then they see exactly those 3 events
  And the dock shows "Kèo Của Tôi" as active
```

### US-6: Honest Pub Meter (M4)

```gherkin
Scenario: Real per-user stats
  Given a user who hosted 2 events, joined 3 and cast 7 votes
  When they view the Lounge
  Then the Pub Meter shows "2 hosted • 3 joined • 7 votes"
  And it no longer shows the made-up "pints" number

Scenario: Computed rank
  Given the rank thresholds defined in the tech spec
  When the user's activity score crosses a threshold
  Then the rank badge shows the matching tier instead of a hardcoded "Diamond"
```

---

## 4. Non-Functional Requirements

- **Quality gates (every milestone)**: lint 0/0, `tsc --noEmit` clean, `format:check` clean, `npm test` green, `npm run build` clean (GOLDEN_RULES §4).
- **Accessibility**: Modals trap focus and close on Esc. Interactive targets are at least 44px. Text meets WCAG AA contrast against Craft Pollen surfaces.
- **i18n**: All new strings go through `react-i18next` (vi + en). No inline `i18n.language === 'en' ? ... : ...` in new code.
- **No behavior changes** in M1–M3. Only M4 adds UI.

---

## 5. Success Metrics

| Metric                     |       Today |                                                             Target |
| :------------------------- | ----------: | -----------------------------------------------------------------: |
| Raw palette classes in TSX |         120 |                                                                  0 |
| Hardcoded hex in TSX       |          24 |                                                                  0 |
| Largest component          | 1,393 lines |                                                        ≤ 400 lines |
| `App.css`                  | 2,236 lines | Reduced (exact target set in tech spec after an unused-rule audit) |
| Prettier failures          |          10 |                                                                  0 |
| Test files                 |           2 |                          ≥ 8 (primitives + characterization tests) |
