# PRD: Bill Splitter & VietQR Settlement (`001-bill-splitter`)

**Feature Slug**: `001-bill-splitter`  
**Status**: Pending Review (Gate 1)  
**Author**: Principal PM Persona / User  
**Target Milestone**: v1.1.0

---

## 1. Executive Summary & Problem Statement

- **User Problem**: After an event is finalized ("Chốt Kèo") and the drinking session ends, calculating who owes what, adjusting for friends who didn't drink alcohol (drivers / non-drinkers), and collecting bank transfers is awkward, slow, and error-prone.
- **Target Persona**:
  - **Host / Party Creator (Chủ Sòng)**: Pays the restaurant/pub upfront and needs to collect exact shares effortlessly without chasing people down.
  - **Guest / Participant (Chiến Thần / Dân Nhậu)**: Wants clear transparency on their individual share and a 1-click scan-to-pay QR code via their banking app.
- **Product Value**: Transforms BeerVote from a pre-event voting tool into an end-to-end event lifecycle companion that resolves the entire post-party settlement friction.

---

## 2. Scope Boundaries

- **In-Scope (v1)**:
  - Total bill input (VND) with quick preset suggestions (e.g. 500k, 1M, 2M, 5M).
  - Participant selection list: all joined guests are included by default, with 1-click toggle switches to include/exclude (e.g., driver, non-drinker).
  - Mathematical calculation: `Share = Total Bill / Number of Active Participants`, rounded to nearest 1,000 VND.
  - Host banking details input (Bank Code/ID, Account Number, Account Name).
  - Standard VietQR rendering (`https://img.vietqr.io/image/...`) with exact split amount and auto-generated transfer description (`BEER-<EVENT_CODE>`).
  - 1-click copy to clipboard for bank account number and transfer description.
- **Out-of-Scope (Deferred to v2)**:
  - Multi-bill itemized receipts (OCR scanning of receipt photos).
  - In-app payment gateway integrations (MoMo/VNPay SDKs).
  - Automated webhook confirmation of incoming bank transfers.

---

## 3. User Stories & Acceptance Criteria

### US-1: Bill Calculation with Active Participant Toggles

**As a** party host,  
**I want to** enter the total restaurant bill and toggle which participants are splitting the cost,  
**So that** non-drinkers or drivers can be fairly excluded from the alcohol bill.

#### Acceptance Criteria (Gherkin):

```gherkin
Scenario: Equal split among all participants
  Given an event with 4 joined participants
  When the host inputs a total bill of 1,200,000 VND
  And all 4 participants are marked active
  Then the split amount per active participant is 300,000 VND

Scenario: Split with excluded non-drinker
  Given an event with 4 joined participants
  When the host inputs a total bill of 1,200,000 VND
  And 1 participant is toggled as non-drinker (inactive)
  Then the split amount per active participant is 400,000 VND (1,200,000 / 3)
  And the inactive participant owes 0 VND

Scenario: Bill rounding to nearest thousand
  Given a total bill of 1,000,000 VND split among 3 active participants
  When the calculation executes
  Then the share per person is rounded to 333,000 VND (or 334,000 VND with remainder accounted)
```

---

### US-2: VietQR Generation & Fast Copy

**As a** participant,  
**I want to** see a scan-ready VietQR code and 1-click copy bank details,  
**So that** I can open my banking app and transfer my share in under 10 seconds.

#### Acceptance Criteria (Gherkin):

```gherkin
Scenario: Generating VietQR image link
  Given host enters Bank "MB", Account "0987654321", Name "NGUYEN VAN A"
  And the per-person split amount is 350,000 VND
  When the settlement modal displays the payment screen
  Then an image tag renders with src containing:
    "https://img.vietqr.io/image/MB-0987654321-compact2.png?amount=350000&accountName=NGUYEN%20VAN%20A"

Scenario: Copying account number to clipboard
  Given the payment screen is visible
  When the user clicks "Sao chép số tài khoản"
  Then the account number is copied to clipboard and a success toast appears
```

---

## 4. Non-Functional Requirements (NFRs)

- **Design System Alignment**: Modal must follow BeerVote's Amber/Gold glassmorphism aesthetic (`bg-amber-950/40 backdrop-blur-xl border border-amber-500/30 text-amber-100`).
- **Responsive**: Fully responsive and mobile-first touch friendly on iOS Safari and Android Chrome.
- **Client-Side Resilience**: Bill calculation utility must be a pure, unit-tested TypeScript function with zero external runtime dependencies.

---

## 5. Success Metrics

- 100% automated test coverage on the bill splitting calculation engine.
- Zero manual math required by host or guests.
