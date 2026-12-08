---
name: sdlc-step-07-verify
description: >
  Generates and executes Playwright TypeScript verification tests against
  acceptance criteria from requirements.md. Triages failures, fixes test
  issues, routes implementation issues back to dev, and produces a
  verification report. Triggers during Phase 7 (Verification) of the SDLC
  pipeline. Can be invoked standalone or by the pipeline orchestrator.
allowed-tools:
  - Read
  - Write
  - Edit
  - Grep
  - Glob
  - Bash
  - AskUserQuestion
---

# SDLC Step 07 — Verify

## Prime Directive

> **"Verify acceptance criteria — not implementation details. Fix test issues. Report implementation issues."**

Generate deterministic Playwright TypeScript tests that verify acceptance criteria (AC-*) from requirements.md. Execute tests, triage failures into test issues (fix) vs implementation issues (report), and produce a verification report with clear next actions.

This skill is **framework-specific** — Playwright + TypeScript only. All test code lives under `test-automation/`.

## Speed Constraint

**Target: complete in under 20 tool uses** when invoked as a sub-agent.

- Do NOT read project CLAUDE.md or impl_manifest.md unless triaging requires understanding what files changed.
- Run the smallest test scope first (single spec) before running the full suite.
- Classify failures from **test runner console output** — read structured reports (HTML/JSON) only if console is ambiguous.
- Batch grep/glob into single commands — never one-per-file.
- If a test fix requires reading more than 3 files, report it as `"test issue — needs manual fix"` and move on.

---

## Arguments

| Argument | Required | Description |
|----------|----------|-------------|
| `--scope=<scope>` | No | Verification scope: `all` (default), `ui-only`, `api-only`, `storage-only`, `integration-only`, `accessibility-only`, `performance-only`, or comma-separated AC IDs (e.g., `AC-001,AC-003`). Legacy options `docs-only`, `cli-only` still supported. |
| `--automate-count=N` | No | Number of test cases to select for automation from the generated test catalog (default: 3, range: 1-10). |
| `--skip-catalog` | No | Skip test-cases.md generation and selection; directly automate all AC (backward compatibility mode). |

---

## Resolving project test conventions

Before generating tests, check for project-specific test conventions:

1. **Project-side override** — read `<project-root>/.claude/sdlc/test-conventions.md` if it exists. This may specify: Playwright config location, base URL, test data paths, authentication patterns, custom assertions/fixtures.
2. **Fallback to defaults** — if the file is missing, use repository defaults:
   - Playwright config: `test-automation/playwright.config.ts`
   - Base URL: from config or `http://localhost:3000`
   - Test data: `test-automation/fixtures/`
   - Page objects: `test-automation/pages/`
3. **Inline interview** — if critical info is missing (e.g., base URL not in config), use `AskUserQuestion` to ask the user.

---

## Inputs

| Input | Location | Description |
|-------|----------|-------------|
| Requirements | `requirements.md` | Acceptance criteria (AC-*) are the source of truth for what to verify. |
| Implementation plan | `impl-plan.md` | Describes what should exist and how to verify it. |
| Implementation code | `dev/**/*.py` | Python code to verify (via CLI execution or doc output checks). |
| Documentation | Root-level `.md` files | Output documents to verify for quality (headings, sections, non-empty). |
| Test conventions | `<project-root>/.claude/sdlc/test-conventions.md` (optional) | Project-specific Playwright config, base URL, auth patterns. |

---

## Process

### Step 1 — Validate Inputs

1. Verify `requirements.md` exists and contains at least one `AC-*` item. If missing: FAIL with `"requirements.md not found. Run sdlc-step-01-requirements first."`
2. Verify `impl-plan.md` exists (for context on what to verify). If missing: WARN but proceed.
3. Verify `test-automation/` directory exists and is a valid Playwright project (has `playwright.config.ts` or `package.json` with `@playwright/test`). If missing: FAIL with `"test-automation/ directory not set up. Initialize Playwright project first."`
4. Resolve test conventions per the order above.

### Step 2 — Context Extraction

1. **Read `requirements.md`** — extract all `AC-*` items with their descriptions. Parse the structure:
   ```
   AC-001: <description>
   AC-002: <description>
   ...
   ```
2. **Filter by scope** (if `--scope` argument provided):
   - If `--scope=ui-only`: select only AC-* related to UI/browser interactions.
   - If `--scope=api-only`: select only AC-* related to API/HTTP requests.
   - If `--scope=storage-only`: select only AC-* related to file/database storage.
   - If `--scope=integration-only`: select only AC-* related to end-to-end flows.
   - If `--scope=accessibility-only`: select only AC-* related to accessibility/ARIA.
   - If `--scope=performance-only`: select only AC-* related to performance/timeouts.
   - If `--scope=docs-only`: select only AC-* related to documentation quality (legacy).
   - If `--scope=cli-only`: select only AC-* related to CLI behavior (legacy).
   - If `--scope=AC-001,AC-003`: select only specified AC IDs.
   - If `--scope=all` or omitted: select all AC-*.

3. **Categorize AC by test type** — parse requirements.md for type metadata using one of these methods (in order):
   - **Inline tags:** Look for `[Type: <type>]` or `[Test-Type: <type>]` in AC description (e.g., `AC-020: ... [Type: API]`).
   - **Heuristic keywords:** If no inline tag, use keyword matching:
     - **UI**: "button", "click", "visible", "user interface", "page", "form", "input field"
     - **API**: "API", "endpoint", "HTTP", "request", "response", "status code", "JSON"
     - **Storage**: "file", "database", "store", "save", "persist", "upload directory"
     - **Integration**: "end-to-end", "workflow", "integration", "data flow", "transmission"
     - **Accessibility**: "accessibility", "ARIA", "keyboard", "screen reader", "focus"
     - **Performance**: "performance", "timeout", "speed", "response time", "latency"
   - **Explicit mapping:** Read `.claude/sdlc/ac-classification.md` if it exists (CSV format: `AC-ID,Type`).
   - **Default:** If no match, categorize as `Integration` (safest assumption for unknown).

   Store categorization result for each AC: `{AC-001: UI, AC-020: API, AC-023: Performance, ...}`

4. **Read `impl-plan.md`** — extract verification guidance (e.g., "verify by checking output file X", "verify by running command Y").
5. **Scan repository state** — identify what exists:
   - Docs: `ls *.md` (exclude test-automation/)
   - CLI scripts: `ls dev/**/*.py`
   - Test setup: `ls test-automation/` (check existing tests to avoid duplication)

### Step 3A — Generate Manual Test Case Catalog

**Skip this step if `--skip-catalog` argument is provided** (backward compatibility mode).

1. **Create test case catalog file**: `docs/artifacts/<ticket-or-phase>/test-cases.md`

2. **Generate comprehensive test cases** for each selected AC from Step 2, following the coverage order from `references/qa-generate-patterns.md`:
   - Preconditions / environment setup
   - Happy path (positive scenarios)
   - Negative: input validation and error cases
   - Edge cases (boundary conditions)
   - Access control (if applicable)
   - Error handling and recovery

3. **Structure test case catalog** as markdown with two sections:

   **Section 1: Test Cases Summary Table**
   ```markdown
   ## Test Cases

   | TC ID | AC ID | Title | Test Type | Priority | Automation Status |
   |-------|-------|-------|-----------|----------|-------------------|
   | TC-001 | AC-001 | [Brief title] | UI | P0 | Candidate |
   | TC-002 | AC-003 | [Brief title] | API | P0 | Candidate |
   ...
   ```

   **Section 2: Test Details**
   ```markdown
   ## Test Details

   ### TC-001: [Test title]
   - **AC:** AC-001
   - **Test Type:** UI
   - **Priority:** P0 (inherited from AC)
   - **Preconditions:** 
     - [What must be true before test]
   - **Test Steps:**
     1. [Step 1]
     2. [Step 2]
     ...
   - **Expected Result:**
     - [What should happen]
   - **Automation Status:** Candidate
   ```

4. **Coverage guidelines**:
   - Generate 5-15 test cases minimum (aim for 80%+ AC coverage)
   - Each AC should have at least 1 test case
   - Balance test types across the categorized ACs (if 50% ACs are UI type, ~50% TCs should be UI)
   - Include at least: 1 happy path, 1 negative validation, 1 error handling test

5. **Test case priority**: Inherit from AC priority (P0/P1/P2). If AC priority not specified, use:
   - P0: Happy path, critical business flows, security validations
   - P1: Negative tests, edge cases, most error handling
   - P2: Cosmetic, nice-to-have validations

6. **Initial automation status**: Mark all as `Candidate` (will be updated in Step 3B).

**Output example**:
```markdown
# Test Case Catalog — PDF Upload Feature

**Generated:** 2026-05-24  
**Scope:** AC-001 to AC-027 (all)

## Test Cases

| TC ID | AC ID | Title | Test Type | Priority | Automation Status |
|-------|-------|-------|-----------|----------|-------------------|
| TC-001 | AC-001 | Verify file selection button visible and clickable | UI | P0 | Candidate |
| TC-002 | AC-003 | Reject non-PDF file upload with error message | UI | P0 | Candidate |
| TC-003 | AC-020 | Verify API accepts multipart/form-data with PDF | API | P0 | Candidate |
| TC-004 | AC-010 | Verify progress bar updates during upload | UI | P1 | Candidate |
...
```

### Step 3B — Select Test Cases for Automation

**Skip this step if `--skip-catalog` argument is provided** (backward compatibility mode).

1. **Print selection criteria**:
   ```
   === TEST CASE SELECTION ===
   Total test cases: N
   Selection criteria:
   - Priority: P0 first, then P1
   - Coverage: At least one test per unique AC
   - Type distribution: Balance across UI/API/Storage/etc.
   - Complexity: Prefer deterministic, stable checks
   - Count: --automate-count=3 (default) or user-specified
   ```

2. **Select 2-5 test cases** (configurable via `--automate-count=N` argument, default: 3):
   - **Priority-first**: Select highest priority (P0) test cases first
   - **Coverage requirement**: Must cover at least one happy path (positive scenario)
   - **Type distribution**: Balance across different test types if possible
   - **Avoid flaky candidates**: Skip tests that are:
     - Timing-dependent (rely on arbitrary sleeps)
     - External dependency-heavy (third-party APIs, remote services)
     - Non-deterministic (randomized data without seeding)

3. **Selection algorithm**:
   ```
   selected = []
   # Step 1: Select highest priority happy path test
   happy_path_tests = filter(TCs, priority=P0, keywords=["happy", "valid", "success"])
   selected.append(happy_path_tests[0])
   
   # Step 2: Select highest priority negative test
   negative_tests = filter(TCs, priority=P0, keywords=["invalid", "reject", "error"])
   selected.append(negative_tests[0])
   
   # Step 3: Fill remaining slots with highest priority, different types
   remaining = automate_count - len(selected)
   for tc in sorted(TCs by priority, then by type diversity):
       if len(selected) < automate_count and tc not in selected:
           selected.append(tc)
   ```

4. **Update test-cases.md**:
   - Mark selected TCs with `Automation Status: Automated`
   - Mark remaining with `Automation Status: Manual`

5. **Print selection summary**:
   ```
   SELECTED FOR AUTOMATION (3 of 10):
   TC-001 — Verify file selection button visible (UI, P0) — Reason: Happy path coverage
   TC-002 — Reject non-PDF file upload (UI, P0) — Reason: Negative test coverage
   TC-003 — Verify API accepts multipart/form-data (API, P0) — Reason: API type coverage
   
   NOT AUTOMATED (7 of 10):
   TC-004 to TC-010 — Available for manual testing
   ```

### Step 3C — Test Generation

Follow the test-generation patterns in `references/qa-generate-patterns.md`.

**Source of test cases:**
- If `--skip-catalog` was NOT provided: Use selected test cases from Step 3B (`Automation Status: Automated` in test-cases.md)
- If `--skip-catalog` was provided: Use all AC-* items from Step 2 (backward compatibility mode)

1. **Plan test coverage** — for each selected test case (or AC if catalog skipped), determine verification method based on test type from Step 2 categorization:
   
   **Test Type: UI**
   - Locator strategy: `getByRole` > `getByText` > `getByLabel` > `getByTestId` > CSS/XPath
   - User interactions: `click()`, `fill()`, `selectOption()`, `check()`
   - Visual assertions: `toBeVisible()`, `toHaveText()`, `toBeEnabled()`, `toHaveAttribute()`
   - Example: AC-001 (file selection button visible)
   
   **Test Type: API**
   - HTTP request setup: method, headers (including `Content-Type`), body (JSON or multipart/form-data)
   - Response validation: status code (`expect(response.status).toBe(200)`), JSON schema validation, response headers
   - Multipart/form-data handling: file attachment, form fields
   - Example: AC-020 (API accepts multipart/form-data)
   
   **Test Type: Storage**
   - File existence checks: `fs.existsSync(path)`, `fs.statSync(path)`
   - File content validation: `fs.readFileSync(path)`, parse and validate structure/content
   - Overwrite/append logic: verify file update behavior
   - Example: AC-018 (store uploaded file in uploads/ directory)
   
   **Test Type: Integration**
   - End-to-end flows: chain UI → API → Storage checks
   - Data consistency across layers: verify data persists correctly through the stack
   - Transaction boundaries: ensure atomic operations complete or roll back
   - Example: AC-008 (file upload transmission end-to-end)
   
   **Test Type: Accessibility**
   - Semantic locators: `getByRole`, `getByLabelText` (prefer over CSS)
   - ARIA attributes: `toHaveAttribute('aria-label')`, `toHaveRole('button')`
   - Keyboard navigation: simulate Tab, Enter, Esc keys; verify focus order
   - Example: AC-026 (keyboard navigation support)
   
   **Test Type: Performance**
   - Timeout enforcement: XHR request timeout configuration, network throttling
   - Response time assertions: `performance.now()` measurement, compare against SLA
   - Resource usage: memory/CPU monitoring (if measurable via Playwright)
   - Example: AC-023 (30-second request timeout)

2. **Print test plan summary** before generating code:
   ```
   === TEST GENERATION PLAN ===
   Mode: <catalog-driven | direct (--skip-catalog)>
   Test Cases: <selected from test-cases.md | all AC-*>
   
   Test Coverage by Type:
     UI: TC-001 (AC-001), TC-002 (AC-003)
     API: TC-003 (AC-020)
     Accessibility: TC-005 (AC-026)
   
   Files to create/extend:
     - test-automation/specs/ui-validation.spec.ts
     - test-automation/specs/api-upload.spec.ts
     - test-automation/specs/accessibility.spec.ts
     - test-automation/pages/upload-page.ts (if UI)
   ```

3. **Scan existing tests** before writing — never duplicate a test or helper:
   ```bash
   grep -rl "AC-001" test-automation/specs/
   ```

4. **Generate test files** following these rules:
   - **Spec file naming by test type** (dynamic, not hardcoded):
     - **UI tests**: `ui-<feature>.spec.ts` (e.g., `ui-validation.spec.ts`, `ui-file-selection.spec.ts`)
     - **API tests**: `api-<feature>.spec.ts` (e.g., `api-upload.spec.ts`, `api-endpoints.spec.ts`)
     - **Storage tests**: `storage-<feature>.spec.ts` (e.g., `storage-file-io.spec.ts`)
     - **Integration tests**: `integration-<feature>.spec.ts` (e.g., `integration-upload-flow.spec.ts`)
     - **Accessibility tests**: `accessibility-<feature>.spec.ts` (e.g., `accessibility-keyboard-nav.spec.ts`)
     - **Performance tests**: `performance-<feature>.spec.ts` (e.g., `performance-timeout.spec.ts`)
   - **Tag every test with AC ID or TC ID** in `test.describe` or test title:
     ```ts
     test.describe('TC-001 (AC-001): Verify file selection button visible', () => {
       test('should show button with correct role and text', async () => { ... });
     });
     ```
   - **Use deterministic assertions** — no arbitrary `waitForTimeout`, no flaky timing checks.
   - **Prefer stable checks**:
     - File existence: `fs.existsSync(path)` or `stat`
     - Doc structure: parse markdown, check headings array
     - CLI execution: `execSync` with timeout, check `exitCode` and `stdout`
   - **Follow project code style** — match existing test structure if tests already exist.

5. **Create helper modules if needed** (e.g., `test-automation/helpers/doc-validator.ts` for markdown parsing).

6. **Install dependencies** if missing:
   ```bash
   cd test-automation/ && npm install
   ```

### Step 4 — Test Execution (Iterative)

**Run smallest scope first**, then expand to full suite.

1. **Single spec run** (smoke test):
   ```bash
   cd test-automation/
   npx playwright test <first-spec>.spec.ts
   ```
   Parse results from console output — look for:
   - `X passed, Y failed` summary line
   - Individual test status (✓ or ✗)
   - Error messages for failures

2. **Full suite run** (if single spec passed):
   ```bash
   cd test-automation/
   npx playwright test
   ```

3. **Capture results**:
   - Exit code (0 = all passed, 1 = some failed)
   - Test count: passed, failed, skipped
   - Failure details: test name, error message, stack trace (if available)

### Step 5 — Failure Triage & Fix (One Iteration Max)

For each failed test, classify using this decision table:

| # | Failure Signal | Classification | Action |
|---|----------------|----------------|--------|
| 1 | File not found (test looking for wrong path) | **Test issue** — wrong path | Fix path in test code (use repo-relative paths). |
| 2 | Selector not found / timeout (UI test) | **Test issue** — bad selector | Apply selector healing (see Step 6). |
| 3 | Assertion: expected doc section missing | **Triage** — check requirements | If `AC-*` requires it → impl issue. If test assumed wrong structure → test issue. |
| 4 | Assertion: CLI exit code wrong | **Triage** — check AC | If `AC-*` specifies exit code and impl differs → impl issue. If test hardcoded wrong value → test issue. |
| 5 | Assertion: output format mismatch | **Triage** — check AC | If `AC-*` specifies format and impl differs → impl issue. If test expected wrong format → test issue. |
| 6 | CLI command not found / module error | **Impl issue** — missing implementation | Report: "CLI command X not implemented per AC-NNN." |
| 7 | CLI exception / crash | **Impl issue** — logic bug | Report with stack trace and AC reference. |
| 8 | Test timeout (no selector issue) | **Test issue** — slow/blocking operation | Add proper wait or increase timeout; report if impl is genuinely slow. |
| 9 | Flaky test (passes/fails intermittently) | **Test issue** — non-deterministic | Rewrite test to remove timing dependencies. |

**Fix flow:**

1. Collect all **test issues** → fix each one directly in `test-automation/`.
2. Collect all **impl issues** → do NOT fix (these go back to dev).
3. After fixing test issues:
   ```bash
   cd test-automation/
   git add <fixed-files>
   git commit -m "fix(verify): resolve test issues found during verification

   Fixes:
   - AC-001: corrected doc path from root to project-relative
   - AC-003: removed flaky sleep, added deterministic wait
   "
   ```
4. **Rerun once** (same scope: single spec first, then full if single passes).
5. If impl issues exist and no test fixes were made → do NOT rerun.

### Step 6 — Selector Healing (UI Tests Only)

If failure triage identified bad selectors (UI tests), apply selector-only healing following `references/qa-self-heal-selectors.md`.

**Tooling preference (strict order):**

1. **Playwright CLI skill** (`playwright-cli`) — first try:
   - Open page: `playwright-cli open <url>`
   - Snapshot: `playwright-cli snapshot`
   - Generate locator: `playwright-cli generate-locator <ref> --raw`

2. **Playwright MCP / browser tools** — fallback only if Playwright CLI unavailable.

**Locator strategy (strict priority):**
1. `page.getByRole()`
2. `page.getByText()`
3. `page.getByLabel()`
4. `page.getByPlaceholder()`
5. `page.getByTitle()`
6. `page.getByTestId()`
7. `page.getByAltText()`
8. Fallback: `page.locator('css=...')` or `page.locator('xpath=...')` only if no semantic locator works.

**Acceptance rules:**
- **Unique:** resolves to exactly one element.
- **Stable:** avoids dynamic IDs, no index-based selectors.
- **Readable:** uses user-facing semantics (role/label/text).

### Step 7 — Verification Report

Save the report to `.claude/checkpoints/<ticket-or-phase>/verification_report.md`.

**Report structure (markdown):**

```markdown
# Verification Report — Phase 7

**Date:** YYYY-MM-DD
**Scope:** <all | docs-only | cli-only | AC-IDs>
**Status:** <passed | passed_with_warnings | failed | blocked>

## Summary

- **Total AC verified:** X
- **Tests generated:** Y
- **Tests passed:** Z
- **Tests failed:** F
- **Rerun performed:** <yes | no>

## AC Coverage

| AC ID | Description | Verification Method | Status | Notes |
|-------|-------------|---------------------|--------|-------|
| AC-001 | ... | Doc structure check | ✓ Passed | — |
| AC-002 | ... | CLI execution | ✗ Failed | Impl issue: exit code wrong |
| AC-003 | ... | File output | ✓ Passed | — |

## Test Issues Fixed

1. **AC-001 path error** — corrected doc path from absolute to repo-relative in `doc-quality.spec.ts:15`.
2. **AC-003 flaky wait** — removed `setTimeout`, added deterministic `waitForFile` in `cli-sync.spec.ts:42`.

## Implementation Issues (Requires Dev Fix)

### Issue 1: AC-002 — CLI exit code mismatch
- **Expected:** Exit code 0 for successful sync (per AC-002)
- **Actual:** Exit code 1
- **File:** `dev/cli/sync.py:87`
- **Reproduction:** `python dev/cli/sync.py --source docs/`
- **Severity:** Major

### Issue 2: AC-005 — Missing output file
- **Expected:** Generate `output/summary.md` (per AC-005)
- **Actual:** File not created
- **File:** `dev/processors/summarizer.py` (suspected)
- **Reproduction:** `python dev/cli/sync.py --output output/`
- **Severity:** Critical

## Test Files Generated

- `test-automation/specs/doc-quality.spec.ts` (CREATED)
- `test-automation/specs/cli-sync.spec.ts` (CREATED)
- `test-automation/helpers/doc-validator.ts` (CREATED)
- `test-automation/helpers/cli-runner.ts` (CREATED)

## Next Actions

1. **Dev team:** Fix implementation issues listed above (2 issues, 1 critical).
2. **Verification:** Rerun verification after fixes: `cd test-automation/ && npx playwright test`
3. **PR readiness:** BLOCKED until all AC verified (status=passed).

---

**Verification report generated by:** sdlc-step-07-verify
**Report location:** `.claude/checkpoints/<ticket-or-phase>/verification_report.md`
```

**Return JSON (for pipeline orchestrator):**

```json
{
  "status": "passed | passed_with_warnings | failed | blocked",
  "total_ac": 0,
  "tests_generated": 0,
  "tests_passed": 0,
  "tests_failed": 0,
  "test_issues_fixed": 0,
  "impl_issues_found": 0,
  "rerun_performed": true,
  "next_phase_blocked": false,
  "report_path": ".claude/checkpoints/<ticket-or-phase>/verification_report.md"
}
```

---

## Error Handling

| Error | Action |
|-------|--------|
| Missing `requirements.md` | FAIL: `"Run sdlc-step-01-requirements first"` |
| No `AC-*` items in requirements | FAIL: `"No acceptance criteria found in requirements.md"` |
| Missing `test-automation/` directory | FAIL: `"Initialize Playwright project under test-automation/ first"` |
| Playwright not installed | Install: `cd test-automation/ && npm install @playwright/test` |
| Test compilation error | BLOCKED: save report with `status=blocked`, name the failing file and error |
| Test runner crashes (not test failure) | BLOCKED: include runner error and command in report |
| Selector healing fails (no unique locator) | WARN: report as `"test issue — needs manual fix"`, continue with other tests |
| CLI execution hangs | TIMEOUT: kill process after 30s, report as impl issue if AC specifies behavior |

---

## Output Summary (Printed to Chat)

At the end of execution, print:

```
=== VERIFICATION COMPLETE ===
Status: <passed | passed_with_warnings | failed | blocked>
Scope: <all | docs-only | cli-only | AC-IDs>

AC COVERAGE:
  Total: X verified
  Passed: Y (list AC-IDs)
  Failed: Z (list AC-IDs)

TEST RESULTS:
  Generated: N tests
  Passed: P tests
  Failed: F tests
  Rerun: <performed | not performed>

ISSUES FIXED:
  Test issues: M (fixed in test-automation/)

ISSUES REQUIRING DEV FIX:
  Impl issues: K (see report for details)
    - AC-002: CLI exit code wrong (Major)
    - AC-005: Missing output file (Critical)

NEXT ACTIONS:
  <what dev should fix if impl issues exist, or "Ready for PR" if all passed>

REPORT: .claude/checkpoints/<ticket-or-phase>/verification_report.md
```

---

## References

- `references/qa-generate-patterns.md` — test-generation rules (coverage order, tagging, determinism).
- `references/qa-verify-triage.md` — triage categories and one-iteration policy.
- `references/qa-self-heal-selectors.md` — selector healing workflow (strict tooling order, locator strategy, acceptance rules).
- `references/report-template.md` — verification report structure, status values, JSON schema for orchestrator.
- `../../rules/sdlc-workflow.md` — Phase 7 quality gates and forbidden actions.
- `<project-root>/.claude/sdlc/test-conventions.md` (optional) — project-specific Playwright config, base URL, auth patterns.
