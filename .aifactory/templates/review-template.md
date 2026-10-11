# QA & Code Review: [Feature Name]

**PRD**: [Link to prd.md](./prd.md)  
**Tech Spec**: [Link to tech-spec.md](./tech-spec.md)  
**Status**: [Passed | Needs Revision]  
**Reviewed By**: [QA Reviewer Persona / User]

---

## 1. Acceptance Criteria Verification

Verify each Gherkin scenario from the signed-off `prd.md`:

- [ ] **US-1 Scenario 1 (Happy Path)**:
  - **Status**: PASSED
  - **Evidence**: Covered in automated test `path/to/test.ts:L20`
- [ ] **US-1 Scenario 2 (Edge Case)**:
  - **Status**: PASSED
  - **Evidence**: Covered in automated test `path/to/test.ts:L45`

---

## 2. Test Execution & Code Quality Audit

- **Unit & Integration Tests**: `[pass count]` passed, `0` failed.
- **Type Checking**: Clean (0 errors).
- **Linter & Style**: Clean (0 warnings).
- **Security & Safety Audit**:
  - Input sanitization verified.
  - No leaked secrets, credentials, or insecure patterns.

---

## 3. Pull Request / Handover Package

### Summary of Changes:

- Bullet points detailing architectural additions and changes.

### How to Test Locally:

```bash
# Exact terminal commands to run the test suite and verify manually
npm test
```

### Git Commit / PR Title Recommendation:

- `feat(<feature-slug>): implement <short description>`
