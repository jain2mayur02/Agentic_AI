# QA Patterns — Generate (AC-driven)

This reference captures the *useful patterns* from prior QA generation agents, adapted to this repo.

## Prime directive
Generate verification that checks **acceptance criteria** and business rules — not implementation details.

## Coverage order
1. Preconditions / environment
2. Happy path (positive)
3. Negative: input validation
4. Edge cases
5. Access control (if applicable)
6. Error handling and recovery

## Tagging / traceability
- Every test case should cite one or more `AC-*` IDs in its title or comments.
- Prefer one test per AC for clarity; combine only when tightly coupled.

## Determinism rules
- No time-based sleeps.
- Prefer stable selectors and file-based assertions.
- Avoid dependence on external network unless required.
- Keep the number of workers from 1 to 4. If the number of test cases is more than 10 then do not use single worker.

## Test Type Patterns

### UI Testing
- **Locator strategy:** `getByRole` > `getByText` > `getByLabel` > `getByPlaceholder` > `getByTitle` > `getByTestId` > `getByAltText` > CSS/XPath (fallback)
- **Assertions:** `toBeVisible()`, `toHaveText()`, `toBeEnabled()`, `toBeDisabled()`, `toHaveAttribute()`, `toHaveValue()`
- **Interactions:** `click()`, `fill()`, `selectOption()`, `check()`, `uncheck()`, `hover()`, `focus()`
- **When to use:** Browser interactions, visual elements, form inputs, user-facing workflows
- **Example AC:** AC-001 (file selection button visible and clickable)

### API Testing
- **Setup:** Configure `baseURL`, headers (e.g., `Content-Type`, `Authorization`), auth tokens
- **Request:** HTTP method (`GET`, `POST`, `PUT`, `DELETE`), endpoint path, request body (JSON or multipart/form-data)
- **Assertions:** Status code (`expect(response.status).toBe(200)`), JSON schema validation, response headers, response body structure
- **Multipart handling:** Use `FormData` for file uploads, verify `Content-Type: multipart/form-data` boundary
- **When to use:** HTTP endpoints, REST APIs, request/response validation
- **Example AC:** AC-020 (API accepts multipart/form-data with PDF file)

### Storage Testing
- **Setup:** Prepare test data directory, cleanup before/after tests (`beforeEach`/`afterEach` hooks)
- **Checks:** File existence (`fs.existsSync(path)`), file metadata (`fs.statSync(path).size`, `.mtime`)
- **Content validation:** Read file (`fs.readFileSync(path)`), parse (JSON, CSV, binary), validate structure/content
- **Assertions:** File path matches expected, content structure correct, file permissions (if applicable)
- **When to use:** File I/O, database persistence, data storage operations
- **Example AC:** AC-018 (store uploaded file in `uploads/` directory with correct filename)

### Integration Testing
- **Flow:** Chain multiple test types (UI → API → Storage) to verify end-to-end workflows
- **Setup:** Full stack required (frontend + backend + database/storage)
- **Assertions:** Data consistency across layers (e.g., UI displays data from API, API persists to storage)
- **Transaction boundaries:** Ensure atomic operations complete or roll back together
- **When to use:** End-to-end workflows, cross-component data flow, system-level behavior
- **Example AC:** AC-008 (file upload transmission from UI through API to storage)

### Accessibility Testing
- **Locators:** Prefer semantic locators (`getByRole`, `getByLabelText`, `getByText`) over CSS/XPath
- **ARIA checks:** Verify ARIA attributes (`aria-label`, `aria-describedby`, `role`, `aria-live`)
- **Keyboard navigation:** Simulate Tab, Enter, Escape, Arrow keys; verify focus order and focus trap
- **Assertions:** `toHaveAttribute('aria-label')`, `toHaveRole('button')`, `toHaveFocus()`
- **When to use:** Keyboard navigation, screen reader support, WCAG compliance, semantic HTML
- **Example AC:** AC-026 (keyboard navigation support for all interactive elements)

### Performance Testing
- **Setup:** Network throttling (Playwright `context.route()`), timeout configuration
- **Timeout checks:** XHR request timeout (`XMLHttpRequest.timeout`), response time measurement
- **Timing:** Use `performance.now()` for precise time measurements, compare against SLA
- **Assertions:** Request completes within SLA (e.g., `< 30s` per AC-023), resource load times
- **Resource usage:** Memory/CPU monitoring (via Playwright `metrics()` if available)
- **When to use:** Response time requirements, timeout enforcement, resource usage limits
- **Example AC:** AC-023 (30-second request timeout on upload endpoint)

## Output checklist
- Each targeted `AC-*` has at least one deterministic verification method.
- Test cases cover all required types: UI, API, Storage, Integration, Accessibility, Performance (as applicable to the story).
- Test catalog (`test-cases.md`) generated with comprehensive coverage (5-15 test cases minimum).
- Selected test cases (2-5) marked for automation with clear selection rationale.
- Remaining test cases documented for manual testing.
- Spec files named by test type (e.g., `ui-<feature>.spec.ts`, `api-<feature>.spec.ts`).
