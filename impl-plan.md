# Implementation Plan

**Project:** PDF Document Upload (Web UI)
**Jira Ticket:** EPMCDMETST-39200
**Date:** 2026-12-07
**Version:** 2.0
**Status:** DRAFT. NOT READY FOR IMPLEMENTATION. Blocked by gates G-1 to G-4 (open design-review blockers). Approval gate (SDLC Step 04, Procedure 6) pending: reply `approved` to finalize.
**Supersedes:** impl-plan v1.0 (2026-05-13). v1.0 targeted requirements v1.0 and architecture v1.0 (`dev/upload/`, MIME validation, CORS, 120 s timeout, 34 ACs). Nothing in v1.0 is reused.

---

## Pipeline Context

| Input | Version | Role in this plan |
|-------|---------|-------------------|
| `user-story.md` | source of truth | Scope check only |
| `requirements.md` | v2.0 (commit 6295611) | FR/NFR/AC IDs used in every step |
| `architecture.md` | v2.0 (DRAFT) | Components, contracts, ADRs, file tree |
| `design-review.md` | 76/100, `approve_with_concerns`, `ready_for_implementation: false` | DR-01 to DR-04 become gates; DR-05 to DR-15 folded into steps or gates |

This plan does not change requirements or architecture. Where a step needs a decision owned by the requirements owner or by architecture v2.1, the step is gated (Wave G) and the options are stated. No decision is made silently.

**Observation for requirements v2.1:** `requirements.md` header says `Status: DRAFT — awaiting approval`, while its Document Status block says `APPROVED by user`. Reconcile in v2.1.

---

## Problem Summary

Build a single-page upload form served by a small Flask process under `dev/pdf_upload/`. A user selects one PDF; the browser validates it (extension and byte size) before any request is built; the file is sent with XMLHttpRequest (which exposes upload progress); the page shows a success message with the file name and an IST timestamp. One user-initiated Retry is offered after a network failure. The server reads and discards the file. Nothing is persisted (Q10). Browser verification is a Playwright + TypeScript suite under `test-automation/`.

---

## Key Requirements & Constraints

| ID | Priority | Summary | Plan coverage |
|----|----------|---------|---------------|
| FR-001 / AC-001 | P0 | "Choose File" opens a PDF file dialog | Steps 8, 10, 21 |
| FR-002 / AC-002 | P0 | One file per selection; a new selection replaces the old | Steps 10, 21 |
| FR-003 / AC-003 | P0 | Non-`.pdf` rejected with "Only PDF files are allowed"; no request | Steps 10, 22 |
| FR-004 / AC-004 | P0 | Size above 52,428,800 bytes rejected with 50 MB message; exact limit accepted | Steps 10, 13, 26 |
| FR-005 / AC-005 | P0 | Valid file transmitted on Upload | Steps 6, 10, 12, 23 |
| FR-006 / AC-006 | P0 | Success message on completion | Steps 10, 23 |
| FR-007 / AC-007 | P0 | Success shows file name and upload time in IST | Steps 10, 23 |
| FR-008 / AC-008 | P1 | Progress percentage visible during upload | Steps 10, 24 |
| FR-009 / AC-009 | P1 | Retry button after network error | Steps 10, 25 |
| FR-010 / AC-010 | P1 | Retry re-sends the same file without re-selection | Steps 10, 25 |
| FR-011 / AC-013 | P1 | Upload with no file shows error; no request | Steps 10, 22 |
| NFR-001 / AC-011 | P1 | Progress updates at intervals of at most 1 s; reaches 100% | Steps 10, 24 (gate G-3) |
| NFR-002 / AC-012 | P1 | All controls and messages on the same page | Steps 8, 23 |

**Fixed constants**
- Size limit: 52,428,800 bytes (50 MiB), inclusive (Q1, A-001).
- Request ceiling: 53,477,376 bytes (52,428,800 + 1,048,576), ADR-009.
- Timezone: `Asia/Kolkata`, suffix `IST` (FR-007).
- Retry: at most 1 retry, so 2 transmissions in total (Q4, OQ-4).
- Progress cadence: 1,000 ms maximum gap (Q5).

**Constraints**
- Python code only in `dev/`. Playwright and TypeScript only in `test-automation/`. No Node tooling in `dev/`. No Python tooling in `test-automation/`.
- No secrets. The feature needs no credentials. Playwright base URL comes from `process.env.BASE_URL`.
- No git commands, branches, or commits in this phase.
- Deletions require explicit user confirmation (CLAUDE.md).

---

## Architecture Summary

| Component | Location | Responsibility |
|-----------|----------|----------------|
| 1. Upload page | `dev/pdf_upload/static/index.html`, `styles.css` | Markup and styling only |
| 2. Upload controller | `dev/pdf_upload/static/upload.js` | State machine, validation, XHR transmission, retry budget, messages |
| 3. HTTP service | `dev/pdf_upload/app.py` (`create_app()`), `__main__.py`, `config.py` | `GET /`, `GET /static/*`, `POST /upload`; JSON receipt; no persistence |
| 4. Verification | `test-automation/` (`playwright.config.ts`, `src/`, `tests/`) | Browser verification of every AC |
| Python tests | `dev/tests/` | Route, limit, and no-persistence tests (pytest, Flask test client) |

**HTTP contract:** `POST /upload`, multipart, field `file`. Success `200 {"status":"received"}`. Errors `400 no_file`, `413 request_too_large`, `500 internal_error`. Plan additions pending gate G-4: `403 forbidden_host` (DR-13) and JSON bodies for `404` and `405` (DR-07).

**Repo file tree after implementation**

```
dev/
├── requirements.txt               (modify)
├── requirements-dev.txt           (new)
├── README.md                      (modify)
├── pdf_upload/
│   ├── __init__.py                (new; package marker, not in architecture tree, no behavior)
│   ├── __main__.py                (new)
│   ├── app.py                     (new)
│   ├── config.py                  (new)
│   └── static/
│       ├── index.html             (new)
│       ├── styles.css             (new)
│       └── upload.js              (new)
└── tests/
    ├── conftest.py                (new)
    ├── test_routes.py             (new)
    ├── test_limits.py             (new)
    └── test_no_persistence.py     (new)

test-automation/
├── playwright.config.ts           (modify)
├── src/
│   ├── pages/UploadPage.ts        (new)
│   └── utils/
│       ├── payloads.ts            (new)
│       ├── networkThrottle.ts     (new)
│       └── progressSampler.ts     (new)
└── tests/
    ├── upload-page.spec.ts        (new)
    ├── upload-validation.spec.ts  (new)
    ├── upload-transmit.spec.ts    (new)
    ├── upload-progress.spec.ts    (new)
    ├── upload-retry.spec.ts       (new)
    ├── upload-large-files.spec.ts (new)
    └── traceability.spec.ts       (new)
```

`test-automation/tsconfig.json` already includes `src/**/*` and the `@/pages` and `@/utils` path aliases. No change is needed.

---

## Design Review Conditions

### Blocking items (must close before this plan is final)

| ID | Issue | Type | Resolved by | Plan treatment |
|----|-------|------|-------------|----------------|
| DR-01 | Zero-byte PDF: default is "transmit and report success" with no requirement behind it | Requirements decision | Gate G-1 | Two alternative tasks in Steps 22 and 23 (Option a / Option b); only one activates |
| DR-02 | Retry bound applies per selection; reset paths undefined | Requirements decision, then architecture correction | Gate G-2, then G-4 | Single helper `shouldResetRetryBudget` in Step 10; variant tests in Step 25 |
| DR-03 | "Writes nothing to disk" is false (Werkzeug spools bodies above 500 KB to the OS temp directory) | Architecture wording and test change | Gate G-4 (wording); Step 14 (test) | Test snapshots working directory and temp directory; asserts no persistent residue |
| DR-04 | A stalled upload emits no progress events. NFR-001 says "during transmission"; AC-011 says "when transmission progresses" | Requirements decision | Gate G-3 | Two alternative tasks in Step 24; only one activates |

### Non-blocking items (folded into steps or gates)

| ID | Disposition |
|----|-------------|
| DR-05 | Throttling uses CDP `Network.emulateNetworkConditions` only (Steps 19, 24). IST check uses `page.clock.setFixedTime` and a literal expected string (Step 23). 50 MB tests run in a separate `large-files` project (Steps 16, 26). |
| DR-06 | ADR-008 wording corrected in G-4. The transport ceiling is the only server-side size rule. Werkzeug 413 behavior without `Content-Length` is checked in Step 13. |
| DR-07 | JSON error handlers for 404, 405, 413, 500 in Step 6. Contract wording amended in G-4. |
| DR-08 | Extension rule defined in G-4 (default below). Edge names tested in Step 22. |
| DR-09 | `lengthComputable === false` fallback: indeterminate text, no percentage (default in G-4). |
| DR-10 | Quality Attributes claim corrected in G-4 (one controller file kept). Playwright covers each state-table row (Steps 22 to 25). |
| DR-11 | One log line per request (method, path, status, `Content-Length`) in Step 6. File name is never logged (asserted in Step 14). |
| DR-12 | R-01 test uses an in-memory payload with `<` in the name (Step 23). |
| DR-13 | Host allow-list default implemented in Step 6 (`127.0.0.1:5000`, `localhost:5000`). Recorded in G-4. |
| DR-14 | `dev/upload/` does not exist in the repository. Migration row removed in G-4. No deletion step. |
| DR-15 | Upload-enabled column defined in the controller state table in Step 10. Recorded in G-4. |

### Defaults proposed for gate decisions

**DR-02 retry scope (Gate G-2).** Two options. Plan default is **Option A**.

| Option | Rule | Consequence |
|--------|------|-------------|
| **A (default)** | Any `change` that yields a file resets the budget to 0. Retry sets it to 1. | Bound is "one Retry per file selection". G5 must be renamed to match. Re-picking the same or a different file reopens one Retry. |
| B | Budget keyed on file identity (`name` + `size` + `lastModified`). A `change` with the same identity does not reset it. | The same file cannot be re-sent in this page session after terminal failure; the user must pick a different file. Harsher for the user. |

Both options share these rules:
- A `change` with zero files (dialog cancelled) is a no-op: selection, budget, and messages stay as they are.
- Before calling `fileInput.click()`, set `fileInput.value = ''` so that re-picking the same file fires `change`.
- Any client-side budget resets on page reload. No option makes the bound enforceable. The owner must accept it as a user-facing bound, since Q4 is user-facing.

**DR-08 extension rule (Gate G-4 default).** The base name must have at least one character before the final dot. The suffix must equal `pdf`, case-insensitively. So `report.PDF` is accepted, while `.pdf`, `report.`, and `a.pdf ` (trailing space) are rejected. No trimming.

**DR-09 fallback (Gate G-4 default).** When `lengthComputable` is false, show "Uploading…" with no percentage. AC-008 is not met in that case, stated explicitly, because `File` bodies normally report a length.

**DR-13 host allow-list (Gate G-4 default).** Implemented in Step 6 as a `before_request` check returning `403 {"error":"forbidden_host"}`. Flask 3.0.0 has no `TRUSTED_HOSTS` setting, so a hook is required.

---

## Pre-Implementation Baseline

**Environment (record before Wave 0; no code)**
- Shell: bash on Windows 11. Python and Node commands below are run from the repo root unless a `cd` is shown.
- `python --version` must be 3.11 or later. Existing `__pycache__` file names indicate CPython 3.13; confirm.
- `node --version` and `cd test-automation && npx playwright --version` must succeed. `package.json` pins `@playwright/test ^1.60.0` and `typescript ^6.0.3`. Playwright 1.60 provides `page.clock` and CDP sessions, which the plan relies on.
- Python venv: `python -m venv dev/.venv` (already gitignored by `dev/.gitignore`).

**Existing state (verified by Glob and Read)**

| Artifact | State | Plan action |
|----------|-------|-------------|
| `dev/app.py`, `dev/config.py`, `dev/validators.py`, `dev/storage.py` | v1, present | Delete after C-1 (Step 5) |
| `dev/test_validators.py`, `dev/test_storage.py` | v1, present | Delete after C-1 (Step 5) |
| `dev/static/index.html`, `styles.css`, `upload.js` | v1, present | Delete after C-1 (Step 5); v2 copies created under `dev/pdf_upload/static/` |
| `dev/requirements.txt` | pins `Flask==3.0.0`, `flask-cors==4.0.0`, `pytest==7.4.3`, `pytest-cov==4.1.0` | Modify (Step 1) |
| `dev/.gitignore` | already excludes `__pycache__/`, `.pytest_cache/`, `.coverage`, `.venv`, `upload/` | No change |
| `dev/README.md`, `dev/TESTING.md`, `dev/RUN_NOTES.md` | v1 text | README refreshed (Step 28); TESTING and RUN_NOTES deleted after C-3 (Step 29) |
| `dev/upload/` | not present | Nothing to delete (DR-14) |
| `dev/.coverage`, `dev/.pytest_cache/`, `dev/__pycache__/` | generated caches | Delete only if the user confirms C-3 (optional) |
| `test-automation/tests/*.spec.ts` (8 files: `backend-api`, `file-validation`, `nfr-accessibility`, `nfr-security`, `success-error-handling`, `upload-progress`, `upload-transmission`, `file-selection`) | v1 criteria (MIME, backend API, WCAG, storage) | Deleted after C-2 (Step 15); new specs use the names in Steps 21 to 27 |
| `test-automation/playwright.config.ts` | baseURL `http://localhost:5000`, no `webServer`, one `chromium` project | Modify (Step 16) |
| `test-automation/tsconfig.json` | already includes `src/**/*` and `@/pages`, `@/utils` aliases | No change |
| `test-automation/fixtures/fake.pdf` | reusable sample | Kept; in-memory generation used for size cases |
| `test-automation/VERIFICATION_REPORT.md`, `test-automation/test-results/` | stale v1 output (many `test-failed-1.png`, `video.webm`) | Deleted only after C-3 (Step 29) |

---

## Gates (Wave G): no code

Phase 5 must not start until every gate below is closed and this plan is approved. CLAUDE.md forbids implementing code before `impl-plan.md` is complete.

| Gate | Blocks | Owner | Closes when |
|------|--------|-------|-------------|
| **G-1** Zero-byte decision (DR-01) | Steps 10, 22, 23 | Requirements owner (user) | Owner picks Option a (reject in browser, new FR/AC and message, requirements v2.1) or Option b (accept as deliberate choice, recorded in requirements v2.1) |
| **G-2** Retry scope and reset paths (DR-02) | Steps 10, 25 | Requirements owner (user) | Owner picks Option A or Option B (see Design Review Conditions). Q4 wording and G5 are updated to match |
| **G-3** Stall coverage under NFR-001 (DR-04) | Step 24 | Requirements owner (user) | Option a: a stall is covered. Requires a non-percentage stall indicator as new requirement scope. Option b: a stall is not covered. Requirements add "while bytes are moving" to NFR-001 and AC-011 |
| **G-4** Architecture v2.1 corrections | Steps 6, 8, 10, 13, 14 | Architecture agent (Phase 2) | Architecture v2.1 applies: DR-02 state-table transitions and Upload-enabled column (DR-15); DR-03 wording in ADR-005, Security item 1, and new R-10; DR-06 ADR-008 wording with the 53,477,376 ceiling; DR-07 JSON error contract; DR-08 extension rule; DR-09 fallback; DR-10 Quality Attributes wording; DR-13 host allow-list and `403 forbidden_host` in the contract; DR-14 migration row removed; OQ-2 and OQ-4 closed; OQ-3 replaced by G-1 outcome; R-11 and R-12 added; header "DRAFT pending design review" corrected |
| **G-5** Requirements v2.1 | Steps 22, 23, 24 (only if G-1 or G-3 changes requirements) | Requirements owner (user) | requirements.md v2.1 committed with new or changed FR/AC IDs. Plan AC references are then re-checked |
| **G-6** Focused design re-review | Wave 0 | Design-review agent (Phase 3) | Re-review of DR-01 to DR-04 and changed ADRs returns `ready_for_implementation: true`. Sequence 4 in design-review.md |
| **G-7** Plan approval | All waves | User | Reply `approved` to this draft (SDLC Step 04, Procedure 6). Status line changes to READY FOR IMPLEMENTATION |

**Deletion confirmations (CLAUDE.md, Bash and deletion rules).** Each cleanup step requires explicit user confirmation. These do not block other steps.

| Confirmation | Covers | Blocks |
|--------------|--------|--------|
| **C-1** | Delete the 9 v1 `dev/` files: `app.py`, `config.py`, `validators.py`, `storage.py`, `test_validators.py`, `test_storage.py`, `static/index.html`, `static/styles.css`, `static/upload.js` | Step 5. Must finish before any `pytest` run from `dev/` root, because v1 test modules import deleted modules |
| **C-2** | Delete the 8 v1 specs in `test-automation/tests/` | Step 15. Must finish before any `npx playwright test` run |
| **C-3** | Delete `dev/TESTING.md`, `dev/RUN_NOTES.md`, `test-automation/VERIFICATION_REPORT.md`, `test-automation/test-results/`, and optionally `dev/.coverage`, `dev/.pytest_cache/`, `dev/__pycache__/` | Step 29 only |

---

## Wave Plan

| Wave | Steps | Depends on | Notes |
|------|-------|------------|-------|
| W0 | 1, 3, 5, 8, 15, 18, 19, 20 | Gates G-4, G-6, G-7; C-1 and C-2 for cleanup steps | Packaging, static HTML skeleton, test helpers, cleanup |
| W1 | 2, 4, 9, 10, 16, 17 | W0 | Config, styles, controller (gated by G-1 to G-3), Playwright config, page object |
| W2 | 6 | W1 | Flask application |
| W3 | 7, 11, 13 | W0 to W2 | Entry point, pytest fixtures, limit tests |
| W4 | 12, 14, 21, 22, 23, 24, 25, 26 | W0 to W3 | Route and persistence tests; Playwright specs (run against the server) |
| W5 | 27, 28, 29 | W0 to W4 | Traceability check, README refresh, cleanup of generated and stale artifacts |

**Totals:** 29 steps across 6 waves. New files: 23. Modified files: 3 (Steps 1, 16, 28). Cleanup steps: 3 (Steps 5, 15, 29).

---

## Implementation Steps

Each step lists: file path and `(new|modify|cleanup)`, purpose, dependencies, AC mapping, actions, and a `Verify:` command. Commands run from the repo root unless `cd` is shown. Python commands assume the venv in `dev/.venv` is active.

Steps are grouped by wave. Step numbers are stable and referenced by the gates above.

### Wave 0

### Step 1: `dev/requirements.txt` (modify)

- **Purpose:** Runtime dependencies for the v2 service only. Replaces the v1 pins.
- **Dependencies:** Gate G-7.
- **AC mapping:** Infrastructure for FR-005 / AC-005 (server half). ADR-001, ADR-010.
- **Actions:**
  1. Replace the file contents with exactly two lines: `Flask==3.0.0`, then `Werkzeug==<version resolved by pip install Flask==3.0.0>`.
  2. Remove `flask-cors` (no CORS, ADR-010), `pytest`, and `pytest-cov`. `pytest` moves to Step 2.
  3. Record the resolved Werkzeug version. Step 28 and the Step 14 docstring cite it (DR-03: spool behavior is version-specific).
- **Verify:** `python -m pip install -r dev/requirements.txt` exits 0. `python -m pip show Werkzeug` reports the pinned version. `Grep` for `flask-cors` in `dev/requirements.txt` returns no matches.

### Step 3: `dev/pdf_upload/__init__.py` (new)

- **Purpose:** Empty package marker so that `python -m pdf_upload` and pytest imports are unambiguous. Not in the architecture file tree; it carries no behavior.
- **Dependencies:** Gate G-7.
- **AC mapping:** Infrastructure.
- **Actions:** Create an empty file.
- **Verify:** `cd dev && python -c "import pdf_upload"` exits 0.

### Step 5: v1 `dev/` modules (cleanup, requires C-1)

- **Purpose:** Remove the v1 implementation so that the v2 package and v2 tests are the only code under `dev/`.
- **Dependencies:** C-1 confirmed by the user. Gate G-4 (the v1 files are replaced, not reused).
- **AC mapping:** None. Architecture Migration table rows for `dev/app.py`, `dev/config.py`, `dev/validators.py`, `dev/storage.py`, `dev/test_validators.py`, `dev/test_storage.py`, `dev/static/*`.
- **Actions:**
  1. After C-1 is confirmed, delete `dev/app.py`, `dev/config.py`, `dev/validators.py`, `dev/storage.py`, `dev/test_validators.py`, `dev/test_storage.py`.
  2. Delete `dev/static/index.html`, `dev/static/styles.css`, `dev/static/upload.js`, then the empty `dev/static/` directory.
  3. Do not touch `dev/__pycache__/` or `dev/.pytest_cache/` here (optional, C-3).
- **Verify:** `Glob` `dev/*.py` returns no files. `Glob` `dev/static/*` returns no files. `Glob` `dev/*` shows only `README.md`, `TESTING.md`, `RUN_NOTES.md`, `requirements.txt`, `.gitignore`, `pdf_upload/`, and generated caches.

---

### Step 8: `dev/pdf_upload/static/index.html` (new)

- **Purpose:** Markup only (architecture Component 1). No logic, no validation.
- **Dependencies:** Gate G-4 (DR-15 button states, DR-10 wording). Gate G-7.
- **AC mapping:** FR-001 / AC-001 (Choose File); FR-002 / AC-002 (no `multiple`); FR-005 (Upload); FR-008 (progress element); FR-009 and FR-010 (Retry); NFR-002 / AC-012 (single document, no navigation).
- **Actions:**
  1. `<!DOCTYPE html>`, `lang="en"`, title "PDF Upload". Stylesheet link `href="/static/styles.css"` (absolute). The page is served at `/`, so a relative `styles.css` would resolve to `/styles.css` and 404.
  2. `<input type="file" id="file-input" accept=".pdf,application/pdf" hidden>`. No `multiple`. `accept` is a browser hint only; validation is in Step 10.
  3. `<button type="button" id="choose-file-btn">Choose File</button>`.
  4. `<p id="selected-file-name"></p>`. Filled only via `textContent` (Step 10, R-01).
  5. `<button type="button" id="upload-btn">Upload</button>`. Not `disabled` in markup: the Idle state accepts Upload and shows the FR-011 error.
  6. `<progress id="upload-progress" max="100" value="0" hidden></progress>` and `<span id="upload-percent" hidden>0%</span>`.
  7. `<div id="message-area" role="status"></div>`. This is the single message region.
  8. `<button type="button" id="retry-btn" hidden>Retry</button>`.
  9. `<script src="/static/upload.js" defer></script>` at the end of `<body>`.
- **Verify:** `Grep` for `multiple` and `innerHTML` in `dev/pdf_upload/static/index.html` returns no matches. `Grep` for `id="message-area"` returns exactly one match.

### Step 15: v1 specs in `test-automation/tests/` (cleanup, requires C-2)

- **Purpose:** Remove v1 specs that encode MIME, backend API, WCAG, and storage criteria. They would fail against v2 and would mask real results.
- **Dependencies:** C-2 confirmed by the user.
- **AC mapping:** None.
- **Actions:** Delete the 8 files listed in Pre-Implementation Baseline. Do not touch `test-automation/fixtures/fake.pdf` (kept).
- **Verify:** `Glob` `test-automation/tests/*` returns no files before Step 21 creates new specs.

### Step 18: `test-automation/src/utils/payloads.ts` (new)

- **Purpose:** In-memory test files. No large binaries are committed (architecture Component 4).
- **Dependencies:** Gate G-7.
- **AC mapping:** Test data for AC-003, AC-004 (boundary 52,428,800 and 52,428,801 bytes), AC-013, and R-01 (name with `<`, DR-12).
- **Actions:**
  1. Export `interface UploadPayload { name: string; mimeType: string; buffer: Buffer }` (a DTO under `src/models/` is also acceptable).
  2. Export `pdfPayload(name: string, sizeBytes: number): UploadPayload`. Starts with `%PDF-1.4\n` and pads to exactly `sizeBytes`.
  3. Export `textPayload(name: string, sizeBytes: number): UploadPayload` for non-PDF content.
  4. Export `MAX_FILE_BYTES = 52_428_800` with a comment that it must equal `dev/pdf_upload/config.py`. The Python test in Step 13 pins the value on the JS side.
  5. Names are passed through unchanged. Do not sanitize in the helper, because the R-01 test depends on the raw name.
  6. Explicit return types on exported functions (TypeScript rules).
- **Verify:** `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0.

### Step 19: `test-automation/src/utils/networkThrottle.ts` (new)

- **Purpose:** Upload throttling for the progress cadence test. This is the only throttling method allowed (DR-05). Delayed routes do not throttle the browser's upload stream.
- **Dependencies:** Gate G-7.
- **AC mapping:** NFR-001 / AC-011 (used by Step 24).
- **Actions:**
  1. `throttleUpload(page: Page, bytesPerSecond: number): Promise<CDPSession>`. Creates `page.context().newCDPSession(page)`, sends `Network.enable`, then `Network.emulateNetworkConditions` with `offline: false`, `latency: 0`, `downloadThroughput: -1`, `uploadThroughput: bytesPerSecond`.
  2. `clearThrottle(session: CDPSession): Promise<void>`. Sends the same call with `uploadThroughput: -1`.
  3. Chromium only. The `chromium` project in `playwright.config.ts` is the only project that uses it.
- **Verify:** `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0.

### Step 20: `test-automation/src/utils/progressSampler.ts` (new)

- **Purpose:** Records every change of the displayed percentage with a timestamp, so the 1 s pass rule (DR-05) is measured from the DOM.
- **Dependencies:** Gate G-7.
- **AC mapping:** FR-008 / AC-008; NFR-001 / AC-011.
- **Actions:**
  1. `startProgressSampler(page: Page): Promise<void>`. Uses `page.evaluate` to attach a `MutationObserver` to `#upload-percent`. Each change appends `{ value: number, t: performance.now() }` to `window.__progressSamples`.
  2. `readProgressSamples(page: Page): Promise<ProgressSample[]>`.
  3. `maxGapMs(samples: ProgressSample[], uploadStartMs: number, completedMs: number): number`. Pure function. Measures: upload start to first sample, between consecutive samples, and last sample to `completedMs`.
  4. `uploadStartMs` is read from the page when Upload is clicked (spec responsibility, Step 24).
- **Verify:** `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0.

---

### Wave 1

### Step 2: `dev/requirements-dev.txt` (new)

- **Purpose:** Dev-only test dependency (ADR-010). Keeps `pytest` out of the runtime file.
- **Dependencies:** Step 1.
- **AC mapping:** Infrastructure for Steps 11 to 14.
- **Actions:** Two lines: `-r requirements.txt` and `pytest==7.4.3`. No `pytest-cov` (ADR-010).
- **Verify:** `python -m pip install -r dev/requirements-dev.txt` exits 0. `python -m pytest --version` prints `pytest 7.4.3`.

### Step 4: `dev/pdf_upload/config.py` (new)

- **Purpose:** Single authoritative source for size limits, bind address, and debug flag (R-07, ADR-008, ADR-009).
- **Dependencies:** Step 3.
- **AC mapping:** FR-004 / AC-004 (server ceiling consistent with limit), ADR-009, R-07.
- **Actions:** Module-level constants with type annotations (`typing.Final`):
  1. `MAX_FILE_BYTES: Final[int] = 52_428_800` (50 MiB, inclusive; authoritative).
  2. `MIB: Final[int] = 1_048_576`.
  3. `MAX_REQUEST_BYTES: Final[int] = MAX_FILE_BYTES + MIB` (53,477,376; ADR-009).
  4. `HOST: Final[str] = "127.0.0.1"`, `PORT: Final[int] = 5000`.
  5. `ALLOWED_HOSTS: Final[frozenset[str]] = frozenset({"127.0.0.1:5000", "localhost:5000"})` (DR-13 default).
  6. `DEBUG: Final[bool] = False`.
  7. No upload folder and no MIME constants (v1 concepts removed).
- **Verify:** `cd dev && python -c "from pdf_upload.config import MAX_FILE_BYTES, MAX_REQUEST_BYTES; assert MAX_FILE_BYTES == 52428800 and MAX_REQUEST_BYTES == 53477376"` exits 0.




### Step 9: `dev/pdf_upload/static/styles.css` (new)

- **Purpose:** Layout and visible state only (architecture Component 1).
- **Dependencies:** Step 8.
- **AC mapping:** NFR-002 / AC-012 (one page); FR-008 (progress visible when shown).
- **Actions:**
  1. `[hidden] { display: none !important; }`. The `hidden` attribute must win over author styles for the progress element, Retry button, and messages.
  2. Single centered column, maximum width 36rem.
  3. Visible `:focus-visible` outline (2 px) on every button.
  4. Disabled buttons: reduced opacity and `cursor: not-allowed`.
  5. Progress bar with visible fill; `#upload-percent` shown beside it.
  6. Message region variants by class: `.message--success` and `.message--error`, applied by Step 10. Colors chosen for contrast. No animations.
  7. Buttons at least 44 by 44 px.
  8. No WCAG tooling and no browser matrix (removed with v1; requirements give neither target).
- **Verify:** `Grep` for `\[hidden\]` in `dev/pdf_upload/static/styles.css` returns exactly one match. Served status is checked in Step 12.

---

### Step 10: `dev/pdf_upload/static/upload.js` (new)

- **Purpose:** The controller (architecture Component 2): validation, state machine, XHR transmission, retry budget, and messages. Kept as one file; the DR-10 wording is corrected in G-4.
- **Dependencies:** Step 8 (element IDs). Gates G-1, G-2, G-3, G-4 must be closed first. These gates set the zero-byte rule, the retry scope, the stall behavior, and the state table below.
- **AC mapping:** AC-001, AC-002, AC-003, AC-004 (client half), AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011 (with G-3), AC-013. Also R-01, R-09, R-11.
- **Actions (one file, in this order):**
  1. **Constants.** `MAX_FILE_BYTES = 52428800`, which must equal `dev/pdf_upload/config.py` (pinned by Step 13). Message catalogue, exact text from architecture.md:
     - Non-PDF: `Only PDF files are allowed`
     - Over limit: `File is larger than the 50 MB limit`
     - No file: `Please choose a PDF file before uploading`
     - Network error: `Upload failed due to a network error.`
     - Generic failure: `Upload failed. Please select the file and try again.`
     - Success: `Upload successful`, then the file name and the IST time.
  2. **Pure validation.** `validateSelection(file: File | null): { ok: true } | { ok: false; message: string }`. No DOM access. Order: no file gives the no-file message; then the extension rule (DR-08 default: base name has at least one character before the final dot, and the suffix lowercased equals `pdf`; no trimming); then size (`file.size <= MAX_FILE_BYTES`). Gate G-1 Option a would add a zero-byte rule here; Option b adds nothing.
  3. **Controller object.** Holds `state`, `selectedFile` (`File | null`), `retryUsed` (boolean). Transitions are listed in the state table below.
  4. **`change` handler.** If `files.length === 0`, do nothing (G-2 rule). Otherwise: store `files[0]`, clear messages, hide Retry, reset `retryUsed` when `shouldResetRetryBudget(previous, next)` is true, set name text with `textContent`, enable Upload, and enter FileSelected.
  5. **`shouldResetRetryBudget(prev, next)`.** Single helper. Option A returns `true` for any file. Option B returns `true` only when `name`, `size`, or `lastModified` differ. The G-2 decision sets which one ships.
  6. **Choose File.** Set `fileInput.value = ''`, then call `fileInput.click()`. This makes a same-file re-pick fire `change`. Disabled while Uploading.
  7. **Upload click.** Ignored unless the Upload button is enabled (state table). Runs `validateSelection`. On failure, show the message and enter ValidationError. No request is built. On success, call `transmit()`.
  8. **`transmit()`.** Builds `FormData` with `append('file', selectedFile)`. Creates `XMLHttpRequest`, `open('POST', '/upload')`, and `send(formData)`. Does not set `xhr.timeout` (ADR-004). Does not throttle progress in JavaScript. The v1 `requestAnimationFrame` throttle is removed, because throttling can delay updates past 1 s. Disables Choose File and Upload, shows the progress element, enters Uploading.
  9. **`xhr.upload.onprogress`.** If `lengthComputable`, set `#upload-progress.value` and `#upload-percent.textContent` to `` `${pct}%` ``. If not, show "Uploading…" with no percentage (DR-09 default).
  10. **`xhr.upload.onload`.** Set progress and percentage to 100.
  11. **`xhr.onload`.** Status 2xx: enter Succeeded. Capture `new Date()`, format with `new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).format(now)`, append `' IST'` (ADR-006). Show the success text, then the file name and time via `textContent`. Any other status: enter Failed (terminal) with the generic message. No Retry.
  12. **`xhr.onerror`.** If `retryUsed` is false, enter NetworkFailed: network message, Retry visible. If `retryUsed` is true, enter Failed (terminal) with the generic message (per the state table; Q6).
  13. **`xhr.ontimeout` and `xhr.onabort`.** Enter Failed (terminal) with the generic message. No Retry (ADR-004, Q6).
  14. **Retry click.** Only when Retry is visible. Set `retryUsed = true`, hide Retry, clear messages, call `transmit()` with the same `selectedFile` object. The file is not re-read (ADR-007).
  15. **Rendering.** Every user-visible string goes in with `textContent`. No `innerHTML` anywhere (R-01). Progress and messages hide when a terminal state is reached.

  **Controller state table (DR-15 default; G-4 records it in architecture v2.1):**

  | State | Upload button | Choose File | Retry | Visible content |
  |-------|---------------|-------------|-------|-----------------|
  | Idle | enabled (click gives no-file error) | enabled | hidden | none |
  | FileSelected | enabled | enabled | hidden | file name |
  | ValidationError | enabled | enabled | hidden | validation message |
  | Uploading | disabled | disabled | hidden | progress and percentage |
  | NetworkFailed | disabled | enabled | visible (only if `retryUsed` is false) | network message |
  | Failed (terminal) | disabled | enabled | hidden | generic message |
  | Succeeded | disabled | enabled | hidden | success, name, IST time |

  Transitions that apply in every state except Uploading: zero-file `change` is a no-op; a `change` with a file replaces the selection and enables Upload.

- **Verify:** `node --check dev/pdf_upload/static/upload.js` exits 0. `Grep` for `innerHTML`, `xhr.timeout`, and `requestAnimationFrame` in `dev/pdf_upload/static/upload.js` each returns no matches. Behavior is verified by Steps 21 to 26.


### Step 16: `test-automation/playwright.config.ts` (modify)

- **Purpose:** Point the suite at the v2 service, start the service for the run, and separate the 50 MB cases (DR-05).
- **Dependencies:** Step 15 (cleanup). Step 7 supplies the server command that `webServer` runs.
- **AC mapping:** Infrastructure for Steps 21 to 27. Architecture Component 4.
- **Actions:**
  1. `baseURL: process.env.BASE_URL || 'http://127.0.0.1:5000'`. Replaces the v1 `localhost` default, because the service binds IPv4 only (IPv6 `localhost` would miss it).
  2. `webServer: { command: process.env.PYTHON_CMD ?? 'python -m pdf_upload', cwd: path.resolve(__dirname, '../dev'), url: 'http://127.0.0.1:5000/', reuseExistingServer: !process.env.CI, timeout: 20000 }`. Use `fileURLToPath(new URL('../dev', import.meta.url))` if Playwright loads the config as ESM. `package.json` is `commonjs`, so `__dirname` is the default.
  3. Projects: `chromium` with `grepInvert: /@large/`; `large-files` with `grep: /@large/` and a per-test timeout of 180000 ms. Both use `devices['Desktop Chrome']`.
  4. Keep the existing reporter, trace, screenshot, and video settings (TypeScript rules).
  5. Keep `forbidOnly` and CI retries as they are.
- **Verify:** `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0. Run-time behavior is verified by the first spec run in Step 21.

### Step 17: `test-automation/src/pages/UploadPage.ts` (new)

- **Purpose:** Page object with locators and actions only. No assertions (TypeScript rules).
- **Dependencies:** Step 8 (element IDs).
- **AC mapping:** Used by Steps 21 to 26.
- **Actions:**
  1. `class UploadPage` with `constructor(private readonly page: Page)`.
  2. Locators by role first: `chooseFileButton` (`getByRole('button', { name: 'Choose File', exact: true })`), `uploadButton` (`{ name: 'Upload', exact: true }`), `retryButton` (`{ name: 'Retry', exact: true }`), `messageArea` (`getByRole('status')`), `progressBar` (`getByRole('progressbar')`).
  3. No role for the hidden input, `#selected-file-name`, or `#upload-percent`. Use the id selector there, and say why in a comment (CSS is the last resort, TypeScript rules).
  4. Actions: `goto()` (`page.goto('/')`), `selectFile(payload: UploadPayload)` (`fileInput.setInputFiles({ name, mimeType, buffer })`), `clickChooseFile()`, `clickUpload()`, `clickRetry()`. Each returns `Promise<void>`.
- **Verify:** `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0.

### Wave 2

### Step 6: `dev/pdf_upload/app.py` (new)

- **Purpose:** Flask application factory (architecture Component 3). Serves the page, accepts the upload, returns a JSON receipt. Reads and discards the file. Writes nothing to disk (ADR-005; persistent storage only, see DR-03).
- **Dependencies:** Step 4 (config). Gate G-4 (DR-07 and DR-13 contract additions).
- **AC mapping:** FR-005 / AC-005 (server receipt); AC-012 (single page served); FR-004 (server ceiling, ADR-009); DR-07, DR-11, DR-13.
- **Actions:**
  1. `create_app() -> Flask`. Sets `MAX_CONTENT_LENGTH = MAX_REQUEST_BYTES` (Step 4). Sets `DEBUG = False`. Registers the static folder (`static/`) at the default `/static` route.
  2. `GET /`: `send_from_directory(static_dir, "index.html")`, 200 `text/html`.
  3. `POST /upload`: if `"file" not in request.files` return `400 {"error":"no_file"}`. Otherwise read the part only to confirm its presence and discard it. Never call `FileStorage.save`. Never use the client file name (not for logs, paths, or responses). Return `200 {"status":"received"}`.
  4. `before_request`: if `request.host` is not in `ALLOWED_HOSTS`, return `403 {"error":"forbidden_host"}` (DR-13 default).
  5. Error handlers, all JSON: 413 gives `{"error":"request_too_large"}`; 500 gives `{"error":"internal_error"}` (log the exception with `logger.exception`, never in the response); 404 gives `{"error":"not_found"}`; 405 gives `{"error":"method_not_allowed"}` (DR-07).
  6. One log line per request in `after_request`: method, path, status, `Content-Length` (DR-11). Standard library `logging`, module logger.
  7. No CORS, no cookies, no sessions, no timeout set (ADR-004).
- **Verify:** `cd dev && python -c "from pdf_upload.app import create_app; app = create_app(); assert app.config['MAX_CONTENT_LENGTH'] == 53477376 and not app.debug"` exits 0. The route behavior is covered by Steps 12 to 14.

### Wave 3

### Step 7: `dev/pdf_upload/__main__.py` (new)

- **Purpose:** Entry point. Starts the Flask development server on `127.0.0.1:5000` with debug off (architecture Deployment).
- **Dependencies:** Step 4, Step 6.
- **AC mapping:** Infrastructure for all Playwright specs (run-time server).
- **Actions:**
  1. `from pdf_upload.app import create_app`; `from pdf_upload.config import HOST, PORT`.
  2. `if __name__ == "__main__": create_app().run(host=HOST, port=PORT, debug=False)`.
  3. Never bind to `0.0.0.0`. No Werkzeug debugger.
- **Verify:** `cd dev && python -m pdf_upload` starts and prints `127.0.0.1:5000`. In another terminal, `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5000/` prints `200`. Stop the server afterwards.

### Step 11: `dev/tests/conftest.py` (new)

- **Purpose:** Shared pytest fixtures: the app, the Flask test client, and filesystem snapshot helpers.
- **Dependencies:** Step 6.
- **AC mapping:** Infrastructure for Steps 12 to 14.
- **Actions:**
  1. `app` fixture: `create_app()` with `TESTING = True`.
  2. `client` fixture: `app.test_client()`.
  3. `snapshot_dirs` helper: returns the set of entries in the working directory and in `tempfile.gettempdir()` (used by Step 14).
  4. Type hints on all fixtures (Python rules).
- **Verify:** `cd dev && python -m pytest tests -q --collect-only` exits 0.

### Step 13: `dev/tests/test_limits.py` (new)

- **Purpose:** Pins the size constants on both sides of the boundary (R-07) and checks the transport ceiling (ADR-009).
- **Dependencies:** Step 4, Step 6, Step 10 (JS constant to pin).
- **AC mapping:** FR-004 / AC-004 (server ceiling and boundary consistency); R-07; R-12 (413 response shape); DR-06 (Werkzeug behavior without `Content-Length`).
- **Actions:**
  1. `MAX_FILE_BYTES == 52_428_800`; `MAX_REQUEST_BYTES == 53_477_376`; `app.config["MAX_CONTENT_LENGTH"] == MAX_REQUEST_BYTES`.
  2. A POST whose body is `MAX_FILE_BYTES + 4096` bytes returns 200 (a file at the inclusive limit with multipart overhead is not rejected by the ceiling).
  3. A POST whose body is `MAX_REQUEST_BYTES + 1` bytes returns `413 {"error":"request_too_large"}`.
  4. A POST with no `Content-Length` header and a body over the ceiling (chunked transfer) is checked; record the observed status. This answers the DR-06 question about Werkzeug.
  5. Pin the JS constant: read `dev/pdf_upload/static/upload.js`, parse `MAX_FILE_BYTES = (\d+)`, and assert it equals `MAX_FILE_BYTES`.
  6. `DEBUG` is off: `app.debug is False`.
- **Verify:** `cd dev && python -m pytest tests/test_limits.py -q` exits 0.

---

### Wave 4

### Step 12: `dev/tests/test_routes.py` (new)

- **Purpose:** Route contract tests with the Flask test client (architecture Testing Strategy, Python).
- **Dependencies:** Step 6, Step 9 (stylesheet served), Step 10 (script served), Step 11.
- **AC mapping:** FR-001 / AC-001 and AC-002 (page markup: one hidden file input, no `multiple`, Choose File control); FR-005 / AC-005 (server receipt); AC-012 (single page at `/`).
- **Actions:**
  1. `GET /` returns 200 and `text/html`. Body contains `id="file-input"`, `accept=".pdf,application/pdf"`, `id="message-area"`, and `/static/upload.js`. Body does not contain `multiple`.
  2. `GET /static/styles.css` and `GET /static/upload.js` return 200.
  3. `POST /upload` with one `file` part returns 200 and exactly `{"status": "received"}` (no other keys).
  4. `POST /upload` without a `file` part returns 400 `{"error": "no_file"}`.
  5. A zero-byte `file` part returns 200. The server is neutral here; the DR-01 decision is client-side.
  6. `GET /missing` returns 404 with JSON `{"error": "not_found"}`. `GET /upload` returns 405 with JSON `{"error": "method_not_allowed"}`.
  7. `POST /upload` with `Host: evil.example` returns 403 `{"error": "forbidden_host"}` (DR-13).
  8. No response body contains the client file name or a stack trace. Use a name with `<img>` markup, in memory only.
- **Verify:** `cd dev && python -m pytest tests/test_routes.py -q` exits 0.

### Step 14: `dev/tests/test_no_persistence.py` (new)

- **Purpose:** Verify that no persistent storage is left by a request (Q10, ADR-005, DR-03). The test asserts no residue. It does not claim that Werkzeug never writes; transient spooling is allowed.
- **Dependencies:** Step 6, Step 11.
- **AC mapping:** FR-005 / AC-005 (transmitted, not stored); Q10; ADR-005; R-10; DR-11 (file name never logged).
- **Actions:**
  1. Snapshot the working directory and `tempfile.gettempdir()` entries before the request (Step 11 helper).
  2. POST a 1 MiB `file` part. This is above Werkzeug's 500 KB spool threshold, so the spool path runs.
  3. Snapshot again after the response. Assert no new entries in either directory.
  4. Monkeypatch `werkzeug.datastructures.FileStorage.save` to raise `AssertionError`. POST a valid file. Assert the route does not call `save`.
  5. Use `caplog`. POST a file named `secret-report.pdf`. Assert the name appears in no log record (DR-11).
  6. Run serially. Concurrent processes can add temp entries and cause false failures. State this in the module docstring.
  7. The docstring cites the Werkzeug version recorded in Step 1.
- **Verify:** `cd dev && python -m pytest tests/test_no_persistence.py -q` exits 0.

---

### Step 21: `test-automation/tests/upload-page.spec.ts` (new)

- **Purpose:** Selection behavior (FR-001, FR-002).
- **Dependencies:** Steps 7 (server), 10, 16, 17, 18.
- **AC mapping:** AC-001, AC-002. FR-002 zero-file rule.
- **Actions:**
  1. "AC-001: Choose File opens a file chooser": start `page.waitForEvent('filechooser')`, click `chooseFileButton`, assert the chooser event fires.
  2. "AC-002: input accepts one PDF": the file input's `accept` contains `.pdf` and the input has no `multiple` attribute.
  3. "AC-002: a second selection replaces the first": select `first.pdf`, then `second.pdf`. `#selected-file-name` shows only `second.pdf`. Upload sends `second.pdf` (checked by request filename).
  4. "FR-002: a cancelled dialog is a no-op": select `keep.pdf`, then `setInputFiles([])`. The name stays `keep.pdf` and Upload stays enabled.
  5. Each test starts from `goto()` (no shared state, TypeScript rules).
- **Verify:** `cd test-automation && npx playwright test tests/upload-page.spec.ts --project=chromium` exits 0.

### Step 22: `test-automation/tests/upload-validation.spec.ts` (new)

- **Purpose:** Client-side rejection with no request (FR-003, FR-011, DR-08, DR-01).
- **Dependencies:** Steps 7, 10, 16, 17, 18. Gate G-1 (zero-byte variant), Gate G-4 (DR-08 rule).
- **AC mapping:** AC-003, AC-013; DR-08; DR-01; R-09.
- **Actions:**
  1. Route spy: count requests whose URL ends with `/upload`. Assert zero for every rejection below.
  2. AC-003: `notes.txt`, `image.jpg`, and `report.pdf.txt` each show `Only PDF files are allowed` and produce no request. Also `report.pdf ` (trailing space; DR-08 default).
  3. DR-08 accepted: `report.PDF` and `report.pdf` are transmitted (request observed).
  4. DR-08 rejected: `.pdf` and `report.` show `Only PDF files are allowed` and produce no request.
  5. AC-013: Upload with no file shows `Please choose a PDF file before uploading` and no request. Upload is enabled in Idle (state table).
  6. R-09 (documented acceptance): a text payload named `renamed.pdf` is transmitted. The test title states that this is the accepted Q2 edge case.
  7. DR-01 (`@dr01`): keep only the variant chosen by G-1.
     - Option a: a zero-byte `empty.pdf` shows the new zero-byte message and produces no request.
     - Option b: a zero-byte `empty.pdf` is transmitted and shows the success message.
- **Verify:** `cd test-automation && npx playwright test tests/upload-validation.spec.ts --project=chromium` exits 0.

### Step 23: `test-automation/tests/upload-transmit.spec.ts` (new)

- **Purpose:** Transmission, success message, confirmation details, and single-page flow (FR-005 to FR-007, NFR-002).
- **Dependencies:** Steps 7, 10, 16, 17, 18.
- **AC mapping:** AC-005, AC-006, AC-007, AC-012. R-01 (DR-12), R-06 (clock fixed in test).
- **Actions:**
  1. AC-005: the POST to `/upload` has a multipart body with `name="file"` and `filename="report.pdf"` (from `request.postDataBuffer()`).
  2. AC-006: `messageArea` shows `Upload successful`.
  3. AC-007: call `page.clock.setFixedTime(new Date('2026-12-07T06:30:00Z'))` before `goto()`. The message contains `report.pdf` and the literal `07/12/2026, 12:00:00 IST`. The expected string is hard-coded, not computed with `Intl` (DR-05).
  4. AC-012: after success, the URL is still `/`, and the file input, Choose File, Upload, and message region are all visible on that page.
  5. R-01 (DR-12): an in-memory payload named `<img src=x onerror=alert(1)>.pdf` shows that name verbatim in `messageArea`. `page.locator('#message-area img')` and `page.locator('img')` both have count 0.
  6. The name test does not create a file on disk (Windows forbids `<` in names).
- **Verify:** `cd test-automation && npx playwright test tests/upload-transmit.spec.ts --project=chromium` exits 0.

---

### Step 24: `test-automation/tests/upload-progress.spec.ts` (new)

- **Purpose:** Progress percentage and cadence (FR-008, NFR-001). Measured from the DOM, under CDP throttling only (DR-05).
- **Dependencies:** Steps 7, 16, 17, 18, 19, 20. Gate G-3 decides the stall variant.
- **AC mapping:** AC-008, AC-011.
- **Actions:**
  1. Chromium only. Throttle with `throttleUpload(page, 256 * 1024)` (Step 19). Use a 2 MiB `pdfPayload`. Expected transfer is about 8 s.
  2. `startProgressSampler(page)` before `goto()`. Read `uploadStartMs = performance.now()` in the page immediately before the Upload click.
  3. AC-008: `percentText` is visible during the upload. At least one sample has a value from 1 to 99.
  4. AC-011: `maxGapMs(samples, uploadStartMs, completedMs) <= 1000`. `completedMs` is the timestamp of the sample whose value is 100.
  5. AC-011: the last sample is 100, and `progressBar` reads 100.
  6. Clear the throttle in `afterEach` with `clearThrottle`.
  7. Calibration: the first run records the observed gaps. If browser buffering pushes a gap above 1 s, record a finding for Phase 7. Do not raise the bound.
  8. G-3 Option a (a stall is covered): add a test that sets upload throughput to 0 mid-transfer and asserts a stall indicator within 1 s. The indicator is new scope, so it needs requirement v2.1.
  9. G-3 Option b (a stall is not covered): the cadence test title states "while bytes are moving". No stall test is added.
- **Verify:** `cd test-automation && npx playwright test tests/upload-progress.spec.ts --project=chromium` exits 0.

### Step 25: `test-automation/tests/upload-retry.spec.ts` (new)

- **Purpose:** Network failure, Retry, the one-retry bound, and the reset paths (FR-009, FR-010, DR-02, R-11, R-12).
- **Dependencies:** Steps 7, 10, 16, 17, 18. Gate G-2 decides the reset variant.
- **AC mapping:** AC-009, AC-010; DR-02; Q6 (non-network failure).
- **Actions:**
  1. AC-009: `page.route('**/upload', (route) => route.abort('connectionfailed'))`. `messageArea` shows `Upload failed due to a network error.`. Retry is visible.
  2. AC-010: click Retry. A second request arrives. Its `file` part has the same filename and the same byte length as the first. The file chooser does not open (no re-selection).
  3. Second abort: the generic message `Upload failed. Please select the file and try again.` appears. Retry is hidden. Upload is disabled. No third request.
  4. Q6 non-network failure: `route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"internal_error"}' })`. Generic message, no Retry.
  5. Zero-file change during NetworkFailed: Retry stays visible and the selection is kept (no-op rule).
  6. G-2 Option A: after Failed, re-picking the same file enables Upload and grants one Retry again. G-2 Option B: re-picking the same file keeps Upload disabled, and a different file enables it. Keep only the variant chosen by G-2.
  7. Reset on a different file: after Failed, picking a different file resets the budget in both options (Retry is available once more).
  8. Each row of the controller state table (Step 10) has at least one assertion across Steps 21 to 25 (DR-10).
- **Verify:** `cd test-automation && npx playwright test tests/upload-retry.spec.ts --project=chromium` exits 0.

### Step 26: `test-automation/tests/upload-large-files.spec.ts` (new)

- **Purpose:** The 50 MB boundary through the full stack (FR-004, Q1). Separated from the main suite for run time and flakiness (DR-05).
- **Dependencies:** Steps 7, 10, 16, 17, 18.
- **AC mapping:** AC-004.
- **Actions:**
  1. Test titles include `@large` so that the `large-files` project picks them up (Step 16).
  2. "@large AC-004: exactly 52,428,800 bytes is accepted": select `pdfPayload('exact.pdf', 52_428_800)`, click Upload, observe the POST and the success message.
  3. "@large AC-004: 52,428,801 bytes is rejected": `File is larger than the 50 MB limit` appears, and the route spy counts zero POSTs.
  4. Each test generates its payload in memory and drops the reference at the end.
  5. Timeout per test is set by the project (180 s).
- **Verify:** `cd test-automation && npx playwright test --project=large-files` exits 0.

### Wave 5

### Step 27: `test-automation/tests/traceability.spec.ts` (new)

- **Purpose:** Doc-quality check. Every AC in `requirements.md` appears in at least one spec (architecture Testing Strategy).
- **Dependencies:** Steps 21 to 26.
- **AC mapping:** All AC-001 to AC-013.
- **Actions:**
  1. Read `path.resolve(__dirname, '../../requirements.md')`. Extract every `AC-\d{3}` (regex).
  2. Read every `.spec.ts` in `tests/` except this file. Assert each AC ID appears in at least one spec.
  3. No browser is needed. The test runs in the chromium project.
- **Verify:** `cd test-automation && npx playwright test tests/traceability.spec.ts --project=chromium` exits 0.

---

### Step 28: `dev/README.md` (modify)

- **Purpose:** Refresh setup and run instructions for v2. Remove v1 claims.
- **Dependencies:** Steps 7, 12 to 14, 21 to 26 (every command in the README has been run).
- **AC mapping:** Documentation. Records the Q10 no-persistence position and the DR-03 transient spool note.
- **Actions:**
  1. Install: `python -m pip install -r dev/requirements-dev.txt`. Record the pinned Werkzeug version from Step 1.
  2. Run: `cd dev && python -m pdf_upload`, then open `http://127.0.0.1:5000/`.
  3. Python tests: `cd dev && python -m pytest tests -q`.
  4. Browser tests: `cd test-automation && npx playwright test` (the `large-files` project is run separately).
  5. Limits: 50 MiB file, inclusive (52,428,800 bytes); transport ceiling 53,477,376 bytes.
  6. Storage: nothing is persisted (Q10). Werkzeug may spool a large request body to the OS temp directory while it is parsed; the file is removed when the request ends (DR-03).
  7. Out of scope: production hosting, authentication, and the downstream pipeline.
- **Verify:** `Grep` for `dev/upload` and `flask-cors` in `dev/README.md` returns no matches.

### Step 29: v1 documents and generated output (cleanup, requires C-3)

- **Purpose:** Remove stale v1 documents that claim completion, and generated output.
- **Dependencies:** C-3 confirmed by the user. Steps 21 to 27 passing.
- **AC mapping:** None.
- **Actions:**
  1. Delete `dev/TESTING.md` and `dev/RUN_NOTES.md`. RUN_NOTES must not be read as current status.
  2. Delete `test-automation/VERIFICATION_REPORT.md` and `test-automation/test-results/`.
  3. Optional (C-3): `dev/.coverage`, `dev/.pytest_cache/`, `dev/__pycache__/`. These are gitignored.
- **Verify:** `Glob` for `dev/TESTING.md`, `dev/RUN_NOTES.md`, and `test-automation/VERIFICATION_REPORT.md` returns no files.

---

## File Manifest (v2)

| File | Change | Step |
|------|--------|------|
| `dev/requirements.txt` | modify | 1 |
| `dev/requirements-dev.txt` | new | 2 |
| `dev/pdf_upload/__init__.py` | new | 3 |
| `dev/pdf_upload/config.py` | new | 4 |
| `dev/pdf_upload/app.py` | new | 6 |
| `dev/pdf_upload/__main__.py` | new | 7 |
| `dev/pdf_upload/static/index.html` | new | 8 |
| `dev/pdf_upload/static/styles.css` | new | 9 |
| `dev/pdf_upload/static/upload.js` | new | 10 |
| `dev/tests/conftest.py` | new | 11 |
| `dev/tests/test_routes.py` | new | 12 |
| `dev/tests/test_limits.py` | new | 13 |
| `dev/tests/test_no_persistence.py` | new | 14 |
| `dev/README.md` | modify | 28 |
| `test-automation/playwright.config.ts` | modify | 16 |
| `test-automation/src/pages/UploadPage.ts` | new | 17 |
| `test-automation/src/utils/payloads.ts` | new | 18 |
| `test-automation/src/utils/networkThrottle.ts` | new | 19 |
| `test-automation/src/utils/progressSampler.ts` | new | 20 |
| `test-automation/tests/upload-page.spec.ts` | new | 21 |
| `test-automation/tests/upload-validation.spec.ts` | new | 22 |
| `test-automation/tests/upload-transmit.spec.ts` | new | 23 |
| `test-automation/tests/upload-progress.spec.ts` | new | 24 |
| `test-automation/tests/upload-retry.spec.ts` | new | 25 |
| `test-automation/tests/upload-large-files.spec.ts` | new | 26 |
| `test-automation/tests/traceability.spec.ts` | new | 27 |

**Deleted after confirmation (not part of the v2 tree):** `dev/app.py`, `dev/config.py`, `dev/validators.py`, `dev/storage.py`, `dev/test_validators.py`, `dev/test_storage.py`, `dev/static/` (Step 5, C-1); eight v1 specs in `test-automation/tests/` (Step 15, C-2); `dev/TESTING.md`, `dev/RUN_NOTES.md`, `test-automation/VERIFICATION_REPORT.md`, `test-automation/test-results/` (Step 29, C-3).

---

## Risks

| ID | Risk | Mitigation in this plan | Status |
|----|------|-------------------------|--------|
| R-01 | Unsafe rendering of file name | `textContent` only (Step 10); in-memory `<img>` name test (Step 23) | Mitigated by test |
| R-02 | Stalled upload misses the 1 s bound | Gate G-3; Step 24 variants | Open (G-3) |
| R-03 | Hung upload stays in Uploading | No timeout (ADR-004, Q6); user reloads | Accepted |
| R-04 | Zero-byte file transmitted | Gate G-1; Step 22 variants | Open (G-1) |
| R-05 | Duplicate on retry in a future pipeline | No persistence (Q10); downstream idempotency is a later story | Accepted; noted in README (Step 28) |
| R-06 | Client clock wrong, timestamp wrong | ADR-006; fixed clock in Step 23 | Accepted |
| R-07 | 50 MB constant duplicated in JS and Python | Step 13 pins the JS value to `config.py`; Step 18 comment | Mitigated |
| R-08 | Cross-site POST to the local service | Bind `127.0.0.1` (Step 7); host allow-list (Steps 6, 12) | Mitigated (DR-13) |
| R-09 | Renamed non-PDF file accepted | Step 22 documents the accepted behavior | Accepted (Q2) |
| R-10 | Request body spooled to OS temp dir | Step 14 asserts no persistent residue; README note (Step 28); ADR-005 wording (G-4) | Mitigated |
| R-11 | Retry budget bypassed by re-selection, cancel, or reload | Gate G-2; Step 10 helper; Step 25 variants | Open (G-2); reload bypass accepted |
| R-12 | Early 413 reported as a network error, Retry offered | Step 13 records the status; the browser path is blocked by client validation | Accepted (bypass only) |

---

## Non-Functional Hardening Tasks

- **Input handling (Step 10):** `textContent` only. Enforced by a `Grep` check for `innerHTML` in the Step 10 verify command.
- **Path safety (Step 6):** the service never builds a filesystem path from the client file name. Verified by Step 14.
- **Resource ceiling (Steps 4, 6, 13):** `MAX_CONTENT_LENGTH` set to `MAX_REQUEST_BYTES`.
- **Process exposure (Steps 4, 7):** bind to `127.0.0.1`; debug off; checked in Step 13.
- **Host header (Steps 4, 6, 12):** allow-list of `127.0.0.1:5000` and `localhost:5000`.
- **No secrets (all steps):** no credentials in the repo. `BASE_URL` and `PYTHON_CMD` come from the environment. No `.env` file is added.
- **Logging (Steps 6, 14):** method, path, status, and `Content-Length` only. No file name, no stack trace in responses.
- **Error responses (Steps 6, 12):** JSON for every status the service emits.

---

## Post-Implementation Checklist

Run in this order after Wave 5. Every item must pass before Phase 6.

1. `cd dev && python -m pytest tests -q` exits 0.
2. `cd test-automation && npx tsc --noEmit -p tsconfig.json` exits 0.
3. `cd test-automation && npx playwright test --project=chromium` exits 0 (includes the traceability check, Step 27).
4. `cd test-automation && npx playwright test --project=large-files` exits 0.
5. `node --check dev/pdf_upload/static/upload.js` exits 0.
6. `Glob` for `dev/*.py` returns nothing outside `dev/pdf_upload/` and `dev/tests/`.
7. `Glob` for `test-automation/tests/*` lists only the seven new specs.
8. Gate outcomes for G-1, G-2, and G-3 are recorded in requirements v2.1. Only the matching variants remain in Steps 22, 24, and 25.
9. Architecture v2.1 closes OQ-2, OQ-3, and OQ-4 and matches the shipped code (state table, error codes, ceiling wording).
10. No file was deleted without confirmations C-1, C-2, and C-3.
11. Commit messages follow `implementation: <brief description>`, scoped to Phase 5. This plan makes no commit.
12. Phase 6 review runs before any PR (CLAUDE.md principle 7).

---

## Pipeline Continuation

1. Gates G-1 to G-4 (requirements owner, architecture v2.1), then G-6 (focused design re-review).
2. G-7: user replies `approved`. The status line then changes to READY FOR IMPLEMENTATION.
3. Phase 5: `@sdlc-step-05-implementation` executes Waves 0 to 5 in order.
4. Phase 6: `@sdlc-step-06-review`. Address Critical and Major findings.
5. Phase 7: `@sdlc-step-07-verify`. Triage failures as test or implementation issues. Record the calibration findings from Step 24.
6. Phase 8: `@sdlc-step-08-pr`, only after user confirmation.

---

## Known Limitations and Out of Scope

Out of scope for this story (requirements Out of Scope):
- Execution of the document processing pipeline after upload
- Server-side validation, storage, and acceptance criteria (Q10)
- Multiple-file or batch upload
- Failures other than network errors (server errors, timeouts, cancellation), per Q6
- Drag-and-drop file selection
- Browser compatibility and WCAG targets (not stated in the story)

Known limits of this design:
- Progress events stop when bytes stop moving (R-02, G-3).
- A client-side retry bound resets on page reload (R-11).
- A renamed non-PDF file is accepted (R-09).
- The displayed time comes from the client clock (R-06).

---

**Document Status:** DRAFT v2.0. NOT READY FOR IMPLEMENTATION. Gates G-1 to G-4 open; approval G-7 pending  
**Next Phase:** Implementation (Phase 5), only after G-7 approval  
**Implementation Agent:** `@sdlc-step-05-implementation`
