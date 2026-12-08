# Implementation Plan

**Jira ticket:** EPMCDMETST-77260

## Pipeline Context

- Requirements: `requirements.md` v2.0, APPROVED
- Architecture: `architecture.md`, DRAFT pending design review
- Design review: `design-review.md`, approve_with_concerns

## Problem Summary

Implement a single-page PDF upload UI with browser-side `.pdf` extension, PDF MIME type, and 50 MB validation. Valid files are sent once to the Flask service with XMLHttpRequest. The UI displays progress, success with an IST timestamp, and repeated retry after network failures.

## Key Requirements & Constraints

- Exactly one file per selection; a later selection replaces the previous file.
- PDF validation requires a case-insensitive `.pdf` extension and `application/pdf` MIME type.
- Maximum accepted size is 50 MB, interpreted as `50 * 1024 * 1024` bytes.
- No upload request is sent for missing, invalid-type, or over-limit files.
- Retry reuses the same `File` and has no fixed limit.
- Success preserves no retry state and clears selection until another file is selected.
- Server storage, server-side validation, CORS, and application transfer timeout are out of scope.

## Architecture Summary

The browser upload controller owns selection, validation, progress, success, and retry state. The Flask service serves the page and receives one multipart field named `file`, without persistence or application-specific timeout behavior. Playwright verifies browser behavior under `test-automation/`; Python unit tests remain under `dev/`.

## Design Review Conditions

- DR-1: accept only `application/pdf` in browser and tests.
- DR-2: clear selection and disable Upload after success.
- DR-3: success rendering shall use browser file state and shall not depend on response JSON.
- DR-4: migration changes shall be scoped and smoke-tested before legacy cleanup.

## Pre-Implementation Baseline

Before changes, run:

```powershell
cd dev
python -m pytest -q
cd ..\test-automation
npx playwright test
```

Record any baseline failures. Do not alter unrelated failures.

## Implementation Steps

### Step 1 - `dev/static/index.html` (modify)

- Purpose: Align control labels and states with the approved single-page flow. Define stable IDs and labels for the file picker, upload action, progress, message, and Retry control.
- Dependencies: None.
- Acceptance mapping: AC-001, AC-006, AC-007, AC-009, AC-012, AC-013.
- Verify: `cd dev && python -m pytest -q test_validators.py test_storage.py`

### Step 2 - `dev/static/styles.css` (modify)

- Purpose: Style file selection, progress, success, error, and disabled states without navigation or framework dependencies.
- Dependencies: Step 1.
- Acceptance mapping: AC-008, AC-009, AC-012.
- Verify: `cd dev && python -m pytest -q`

### Step 3 - `dev/static/upload.js` (modify)

- Purpose: Implement the browser state machine, one-file replacement, `.pdf` plus `application/pdf` validation, 50 MB boundary checks, missing-file handling, XHR progress, repeated Retry, and success reset.
- Dependencies: Steps 1-2.
- Acceptance mapping: AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013.
- Verify: `cd test-automation && npx playwright test`

### Step 4 - `dev/app.py` (modify)

- Purpose: Preserve the same-origin page route and multipart `POST /upload` contract. Remove CORS setup, persistence calls, server-side validation calls, fixed timeout configuration, and legacy error handlers that return storage-related behavior.
- Dependencies: Step 3.
- Acceptance mapping: AC-005, AC-006.
- Verify: `cd dev && python -m pytest -q`

### Step 5 - `dev/config.py` (modify)

- Purpose: Remove upload-folder, size-limit, and timeout settings that are no longer used by the active route.
- Dependencies: Step 4.
- Acceptance mapping: AC-004.
- Verify: `cd dev && python -m pytest -q test_validators.py test_storage.py`

### Step 6 - `dev/test_validators.py` (modify)

- Purpose: Update unit tests to enforce `.pdf` plus PDF MIME semantics and the 50 MB inclusive byte boundary if validator functions remain in active use.
- Dependencies: Step 5.
- Acceptance mapping: AC-003, AC-004.
- Verify: `cd dev && python -m pytest -q test_validators.py`

### Step 7 - `dev/test_storage.py` (modify or retire)

- Purpose: Remove or adjust persistence tests if no active storage component remains. Do not preserve tests for behavior excluded from the approved requirements.
- Dependencies: Steps 4-5.
- Acceptance mapping: Migration only.
- Verify: `cd dev && python -m pytest -q test_storage.py`

### Step 8 - `test-automation/fixtures/` (modify)

- Purpose: Add deterministic valid-PDF, invalid-type, exact-boundary, and over-limit browser fixtures without committing very large binary files.
- Dependencies: Step 3.
- Acceptance mapping: AC-002, AC-003, AC-004.
- Verify: `cd test-automation && npx playwright test`

### Step 9 - `test-automation/` Playwright specs (modify/add)

- Purpose: Add acceptance-level browser coverage for file selection, replacement, invalid type, size boundary, no selection, progress, success, repeated retry, and single-page behavior.
- Dependencies: Steps 3-4 and 8.
- Acceptance mapping: AC-001 through AC-013 and NFR-001/NFR-002.
- Verify: `cd test-automation && npx playwright test`

### Step 10 - `test-automation/playwright.config.ts` (modify)

- Purpose: Ensure BASE_URL is environment-configurable and local Flask is the test target.
- Dependencies: Step 9.
- Acceptance mapping: NFR-002.
- Verify: `cd test-automation && npx playwright test --list`

### Step 11 - Legacy cleanup `dev/storage.py`, `dev/upload/` (modify/remove)

- Purpose: Remove active persistence code and its runtime directory only after route and tests pass. Preserve unrelated files.
- Dependencies: Steps 4-7 and a passing smoke test.
- Acceptance mapping: Migration/R-03.
- Verify: `cd dev && python -m pytest -q && cd .. && git diff --stat`

### Step 12 - `test-automation/VERIFICATION_REPORT.md` (modify)

- Purpose: Prepare the verification report structure for the verification phase. Do not record fabricated pass results.
- Dependencies: Step 9.
- Acceptance mapping: Verification evidence only.
- Verify: Confirm it contains real commands and pending/not-run status until verification executes.

## Wave Plan

### Wave 0 - Baseline and markup

- Steps 1-2
- Establishes stable UI structure and visual states.

### Wave 1 - Browser and service behavior

- Steps 3-5
- Implements the approved upload flow and removes incompatible v1 behavior.

### Wave 2 - Focused tests and fixtures

- Steps 6-10
- Adds unit and browser acceptance coverage.

### Wave 3 - Cleanup and reporting

- Steps 11-12
- Removes legacy persistence only after passing checks and prepares the verification report.

## Risks

- MIME values vary across browsers: restrict tests and implementation to `application/pdf` as resolved in DR-1.
- Exact 50 MB fixture behavior may exceed browser or test platform limits: generate sparse or in-memory test content where possible.
- Removing CORS or storage may affect undeclared local integrations: this is an explicit migration change, not a backward-compatibility requirement.
- Retry route intercepts must be ordered and scoped so unrelated network behavior is not suppressed.
- Success reset behavior must remain consistent across UI and tests.

## Non-Functional Hardening Tasks

- Render all file names with `textContent`.
- Do not use fixed application transfer timeouts.
- Update progress only through native upload events and show 100% on upload completion.
- Format success timestamps with `Intl.DateTimeFormat` and `Asia/Kolkata`.
- Preserve the same selected `File` object for repeated retry.
- Keep the upload flow on one page.
- Keep secrets and credentials outside source code.

## Post-Implementation Checklist

- [ ] All P0 acceptance criteria pass.
- [ ] Invalid files produce no network request.
- [ ] Exactly 50 MB is accepted and 50 MB + 1 byte is rejected.
- [ ] Replacement clears the previous selection.
- [ ] Success shows filename and IST timestamp.
- [ ] Repeated network failure keeps Retry available.
- [ ] Legacy storage and timeout behavior are removed.
- [ ] Python tests pass under `dev/`.
- [ ] Playwright tests pass under `test-automation/`.
- [ ] No Python tooling exists under `test-automation/`.
- [ ] No Playwright or TypeScript tooling is added under `dev/`.

## Pipeline Continuation

After this plan is approved and written:

1. Enter Phase 5 implementation.
2. Implement in wave order.
3. Enter Phase 6 review only after implementation changes are complete.
4. Enter Phase 7 verification and run Playwright acceptance tests.
5. Enter Phase 8 PR only after verification passes and the user approves branch/PR actions.
