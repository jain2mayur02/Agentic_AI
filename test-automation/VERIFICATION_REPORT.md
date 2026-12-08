# Verification Report - PDF Upload System

**Date:** 2026-11-03 (re-run; initial run 2026-05-13)
**Jira Ticket:** EPMCDMETST-39200
**Verification Agent:** sdlc-step-07-verify
**Status:** PASSED WITH WARNINGS

---

## Summary

- **Acceptance criteria:** 34 total, each mapped to at least one test
- **Tests:** 60 total, **60 passed**, 0 failed, 0 skipped
- **Stability:** two consecutive full runs, both 60/60, no flaky results
- **Implementation issues:** none found
- **Rerun performed:** yes

---

## What Changed Since the 2026-05-13 Run

### Test code fixes

1. `src/pages/UploadPage.ts` - removed the `waitForEvent('filechooser')` wait. The method is now `clickSelectFileButtonAndCheckInputOpened()`, which installs a click listener on `#fileInput`, clicks the visible button, and returns whether the hidden input was activated.
2. `tests/file-selection.spec.ts` (AC-002) - uses the new helper and asserts `true`. AC-002 has no file to attach, so `setInputFiles` does not apply here; the click listener is the deterministic equivalent.

The other six spec files contain no file-chooser code. They already attach files through `UploadPage.selectFile()` (`setInputFiles` on `#fileInput`), so they needed no edits.

### Root cause of the earlier failures

- The file-chooser pattern was not the blocker for most tests. Only AC-002 used it.
- On re-run, the blocker was the missing Playwright Chromium binary (`browserType.launch: Executable doesn't exist`). Running `npx playwright install chromium` resolved it. Once installed, all 60 tests passed.
- Environment: the backend was started with `uv run --no-project --python 3.13 --with Flask==3.0.0 --with flask-cors==4.0.0 python app.py` from `dev/` because no Python interpreter was on PATH.

---

## AC Coverage

| AC ID | Requirement | Test File | Status | Notes |
|-------|-------------|-----------|--------|-------|
| AC-001 | Choose PDF File button | file-selection | PASS | |
| AC-002 | Button opens file input | file-selection | PASS | Fixed (click listener, see above) |
| AC-003 | Extension check (.pdf, case-insensitive) | file-validation | PASS | |
| AC-004 | MIME type check (application/pdf) | file-validation | PASS | Warning: see Test Quality Warnings |
| AC-005 | Invalid type error message | file-validation | PASS | |
| AC-006 | Reject files over 50 MB | file-validation | PASS | |
| AC-007 | Size limit error message | file-validation | PASS | |
| AC-008 | POST to /upload, multipart/form-data | upload-transmission | PASS | |
| AC-009 | Upload completes within 2 minutes | upload-transmission | PASS | |
| AC-010 | Progress indicator shown during upload | upload-progress | PASS | |
| AC-011 | Progress updates at least once per second | upload-progress | PASS | |
| AC-012 | Progress 0-100% | upload-progress | PASS | |
| AC-013 | Success message displayed | success-error-handling | PASS | |
| AC-014 | Success message includes filename | success-error-handling | PASS | |
| AC-015 | Network error message | success-error-handling | PASS | |
| AC-016 | Server error (5xx) message | success-error-handling | PASS | |
| AC-017 | Retry button, retry without reselect | success-error-handling | PASS | |
| AC-018 | File stored in upload directory | backend-api | PASS | |
| AC-019 | Same-name upload overwrites | backend-api | PASS | |
| AC-020 | /upload accepts POST | backend-api | PASS | |
| AC-021 | Accepts multipart/form-data with file field | backend-api | PASS | |
| AC-022 | Python Flask backend | backend-api | PASS | Warning: see Test Quality Warnings |
| AC-023 | Upload request timeout 2 minutes | nfr-accessibility | PASS | |
| AC-024 | Timeout shows error and retry | nfr-accessibility | PASS | |
| AC-025 | Semantic HTML | nfr-accessibility | PASS | |
| AC-026 | Keyboard navigation | nfr-accessibility | PASS | |
| AC-027 | WCAG 2.1 AA targets | nfr-accessibility | PASS | Warning: see Test Quality Warnings |
| AC-028 | Client-side extension validation | nfr-security | PASS | |
| AC-029 | MIME validation (client and server) | nfr-security | PASS | Warning: see Test Quality Warnings |
| AC-030 | Virus scanning out of scope | nfr-security | PASS | Warning: see Test Quality Warnings |
| AC-031 | Single standalone page | nfr-accessibility | PASS | |
| AC-032 | Drag-and-drop out of scope | nfr-accessibility | PASS | |
| AC-033 | UI interactions within 200 ms | nfr-accessibility | PASS | Warning: wall-clock timing |
| AC-034 | Browser compatibility | nfr-accessibility | PASS | Warning: Chromium only |

Per-file test counts: file-selection 4, file-validation 6, upload-transmission 4, upload-progress 5, success-error-handling 9, backend-api 8, nfr-accessibility 15, nfr-security 9 (total 60).

---

## Implementation Issues

None. All 60 tests pass against the current `dev/` implementation.

---

## Test Quality Warnings (non-blocking)

1. **AC-004 / AC-029 (client MIME path not isolated):** the client-side test uses `image.jpg`, which the extension check rejects first, so the MIME branch in `upload.js` is never exercised. Recommended: attach a file named `fake.pdf` with `mimeType: 'image/jpeg'` via `setInputFiles({ name, mimeType, buffer })`.
2. **AC-022 (Flask backend):** the test confirms the page loads with the expected heading. It does not confirm the server is Flask.
3. **AC-027 (WCAG 2.1 AA):** the test checks ARIA attributes, `lang`, and doctype. It is not an automated WCAG audit (no axe-core).
4. **AC-030 (virus scanning out of scope):** the test asserts only that some message appears.
5. **AC-033 (200 ms):** measured with wall-clock time including Playwright round-trips. May be sensitive to machine load.
6. **AC-034 (browser compatibility):** only Chromium is configured in `playwright.config.ts`. Firefox and WebKit are not run.
7. **Shared fixture files:** several spec `beforeAll` hooks rewrite the same fixture (for example `valid.pdf`) while `workers: 4` runs specs in parallel. No failures were seen in two runs, but this is a latent race.

---

## Test Files

| File | Tests | AC Coverage |
|------|-------|-------------|
| tests/file-selection.spec.ts | 4 | AC-001, AC-002 |
| tests/file-validation.spec.ts | 6 | AC-003 to AC-007 |
| tests/upload-transmission.spec.ts | 4 | AC-008, AC-009 |
| tests/upload-progress.spec.ts | 5 | AC-010 to AC-012 |
| tests/success-error-handling.spec.ts | 9 | AC-013 to AC-017 |
| tests/backend-api.spec.ts | 8 | AC-018 to AC-022 |
| tests/nfr-accessibility.spec.ts | 15 | AC-023 to AC-027, AC-031 to AC-034 |
| tests/nfr-security.spec.ts | 9 | AC-028 to AC-030 |

---

## How to Reproduce

1. Start the backend from `dev/`: `python app.py` (Flask on `http://localhost:5000`). Install dependencies from `dev/requirements.txt` first.
2. Install the browser once: `cd test-automation && npx playwright install chromium`
3. Run: `cd test-automation && npx playwright test`

---

## Verification Gate

| Criterion | Result |
|-----------|--------|
| Playwright tests pass | Yes (60/60, two runs) |
| Acceptance criteria verified | Yes (34/34 mapped and passing) |
| Test report generated | Yes (this file) |
| Failures triaged | Yes (all earlier failures were test or environment issues; none were implementation issues) |

**Gate status:** PASSED WITH WARNINGS. Warnings above are depth-of-check gaps, not failing checks. Phase 8 (PR) can proceed once the user accepts these warnings.
