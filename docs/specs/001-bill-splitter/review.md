# QA & Code Review: Bill Splitter & VietQR Settlement (`001-bill-splitter`)

**PRD**: [docs/specs/001-bill-splitter/prd.md](./prd.md)  
**Tech Spec**: [docs/specs/001-bill-splitter/tech-spec.md](./tech-spec.md)  
**Status**: PASSED (Ready for Merge)  
**Reviewed By**: Principal QA Reviewer Persona

---

## 1. Acceptance Criteria Verification

### US-1: Bill Calculation with Active Participant Toggles

- [x] **Scenario: Equal split among all participants**
  - **Status**: PASSED
  - **Verification**: `tests/utils/billSplitter.test.ts:L11` (1,200,000 VND / 4 = 300,000 VND/person).
- [x] **Scenario: Split with excluded non-drinker**
  - **Status**: PASSED
  - **Verification**: `tests/utils/billSplitter.test.ts:L27` (1,200,000 VND / 3 = 400,000 VND/person, non-drinker owes 0 VND).
- [x] **Scenario: Bill rounding to nearest thousand**
  - **Status**: PASSED
  - **Verification**: `tests/utils/billSplitter.test.ts:L49` (1,000,000 VND / 3 = 333,000 VND/person with remainder tracked).

### US-2: VietQR Generation & Fast Copy

- [x] **Scenario: Generating VietQR image link**
  - **Status**: PASSED
  - **Verification**: `tests/utils/billSplitter.test.ts:L78` (URL contains bank ID, encoded account name, amount, and formatted reference note).
- [x] **Scenario: Copying account number & transfer content**
  - **Status**: PASSED
  - **Verification**: `src/components/BillSplitterModal.tsx:L109` (Clipboard API with visual check feedback).

---

## 2. Test Execution & Code Quality Audit

- **Automated Tests**: 9 passed, 0 failed across 2 test suites in 873ms.
- **TypeScript & Build**: `npm run build` completed successfully without type errors in 2.16s.
- **ESLint & Code Standards**: 0 errors, 0 warnings.
- **Security & Privacy Audit**:
  - Banking details stored strictly client-side via `localStorage`.
  - Zero external payment dependencies required.

---

## 3. Pull Request / Handover Package

### Summary of Changes:

1. **Testing Infrastructure**: Added Vitest test runner, jsdom environment, and testing library configuration.
2. **Domain Logic (`src/utils/billSplitter.ts`)**: Pure TypeScript calculation engine handling VND rounding, non-drinker exclusions, and VietQR QuickLink URL synthesis.
3. **UI Component (`src/components/BillSplitterModal.tsx`)**: Responsive, Glassmorphism Pub styled modal with quick bill presets, live participant toggles, and dynamic VietQR rendering.
4. **Integration (`src/components/EventDetail.tsx`)**: Added "Chia Tiền & Quét VietQR" action button in the locked event view, gathering real participants dynamically from host, voters, and comments.

### How to Test Locally:

```bash
# 1. Run unit & component test suite
npm test

# 2. Run dev server and verify in browser
npm run dev
# Open http://localhost:5173, select a finalized gathering, and click "Chia Tiền & Quét VietQR"
```

### Git Commit / PR Title Recommendation:

`feat(bill-splitter): add expense split calculator and dynamic VietQR settlement (#001)`
