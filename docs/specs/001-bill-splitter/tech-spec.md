# Technical Specification: Bill Splitter & VietQR Settlement (`001-bill-splitter`)

**PRD Reference**: [docs/specs/001-bill-splitter/prd.md](./prd.md)  
**Status**: Pending Review (Gate 2)  
**Author**: Principal Systems Architect Persona

---

## 1. Context & Architectural Impact

- **Modules Affected**:
  - `src/types/index.ts` (Add `BillSplitParticipant`, `SplitResult`, `BankInfo` interfaces)
  - `src/utils/billSplitter.ts` (NEW: Pure calculation and VietQR URL formatting)
  - `src/components/BillSplitterModal.tsx` (NEW: Glassmorphism settlement modal)
  - `src/components/EventDetail.tsx` (Integrate "💰 Chia Tiền & VietQR" trigger button)
- **Dependencies**: No external runtime packages needed! Utilizes existing Lucide icons and VietQR image API.
- **Testing**: `tests/utils/billSplitter.test.ts` and `tests/components/BillSplitterModal.test.tsx` using Vitest & React Testing Library.

---

## 2. Interface Contracts & Data Models

### TypeScript Definitions

```typescript
export interface BillParticipant {
  id: string;
  name: string;
  isActive: boolean;
}

export interface SplitResult {
  totalAmount: number;
  activeCount: number;
  amountPerPerson: number;
  remainder: number;
  shares: Array<{
    participantId: string;
    name: string;
    amount: number;
    isActive: boolean;
  }>;
}

export interface BankInfo {
  bankId: string; // e.g. "MB", "VCB", "TCB", "ICB"
  accountNo: string;
  accountName: string;
}

export interface VietQRParams {
  bankId: string;
  accountNo: string;
  accountName: string;
  amount: number;
  description: string;
}
```

### Core Utility Signatures (`src/utils/billSplitter.ts`)

```typescript
export function calculateSplitBill(
  totalAmount: number,
  participants: BillParticipant[],
  roundingTo: number = 1000
): SplitResult;

export function buildVietQRUrl(params: VietQRParams): string;
```

---

## 3. UI/UX Flow & Component Structure

- **Button in `EventDetail.tsx`**:
  - Rendered in the locked banner or action row:
    `<button onClick={() => setShowBillSplitter(true)} className="btn-amber flex items-center gap-2">`
    `<Receipt className="w-4 h-4" /> Chia Tiền & VietQR`
    `</button>`
- **Modal Component (`BillSplitterModal.tsx`)**:
  - Tab 1: **Tính Tiền (Calculator)**
    - Total amount input with quick VND presets (`500.000đ`, `1.000.000đ`, `2.000.000đ`, `5.000.000đ`).
    - Participant list with interactive checkboxes (default all active).
    - Live breakdown: `Mỗi người: [amountPerPerson] đ` (với [activeCount] người tham gia).
  - Tab 2: **Quét Mã VietQR (Payment)**
    - Host bank info fields (persisted to `localStorage`).
    - Rendered VietQR image badge.
    - 1-click copy buttons for Account Number and Transfer Content.

---

## 4. Sequential Atomic Task Breakdown (TDD Execution Plan)

- [x] **Task 1: Unit Tests for Calculation Engine**
  - **File**: `tests/utils/billSplitter.test.ts`
  - **Action**: Test equal split, non-drinker exclusion, zero participants edge case, 1,000đ rounding, and VietQR URL formatting.
  - **Verification**: `npx vitest run tests/utils/billSplitter.test.ts` (fails initially).

- [x] **Task 2: Implement Calculation Engine**
  - **File**: `src/utils/billSplitter.ts`
  - **Action**: Implement `calculateSplitBill` and `buildVietQRUrl`.
  - **Verification**: `npx vitest run tests/utils/billSplitter.test.ts` (passes 100%).

- [x] **Task 3: Unit Tests for BillSplitterModal**
  - **File**: `tests/components/BillSplitterModal.test.tsx`
  - **Action**: Test modal rendering, bill input, participant toggling, and tab switching.
  - **Verification**: `npx vitest run tests/components/BillSplitterModal.test.tsx` (fails initially).

- [x] **Task 4: Implement BillSplitterModal Component**
  - **File**: `src/components/BillSplitterModal.tsx`
  - **Action**: Build full component with Amber glassmorphism styles, tabs, VietQR display, and clipboard copy.
  - **Verification**: `npx vitest run tests/components/BillSplitterModal.test.tsx` (passes 100%).

- [x] **Task 5: Wire Modal into EventDetail & Full Regression Run**
  - **File**: `src/components/EventDetail.tsx`
  - **Action**: Add trigger button in locked event view, wire state and participant list.
  - **Verification**: `npm test` and `npm run build` pass cleanly without errors.
