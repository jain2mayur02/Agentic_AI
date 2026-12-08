# QA Patterns — Verify + Triage

This reference captures the *useful patterns* from prior QA verification agents, adapted to this repo.

## Prime directive
Run the tests, trust the results, and triage failures correctly.

## Triage categories

### Test Issues (fix under `test-automation/`)

**General Test Issues:**
- Wrong paths to repo-root files (use relative paths from project root)
- Flaky timing / non-determinism (remove arbitrary sleeps, add deterministic waits)
- Incorrect assumptions about environment (wrong URLs, missing env vars)
- Test data issues (hardcoded values that changed, missing fixtures)

**UI Test Issues:**
- Selector/locator breakages (element not found, stale element)
- Wrong locator strategy (using CSS/XPath when semantic locator available)
- Timing issues (clicking before element is ready, not waiting for state)
- Page object path wrong (importing from wrong file)

**API Test Issues:**
- Wrong endpoint URL (typo in path, missing base URL)
- Incorrect request headers (missing `Content-Type`, wrong `Authorization`)
- Malformed request body (JSON syntax error, wrong multipart boundary)
- Response parsing error (expecting JSON when response is HTML/text)

**Storage Test Issues:**
- Wrong file path (absolute instead of relative, incorrect directory)
- File not found in test (race condition, async file write not awaited)
- Incorrect file content assertions (comparing binary as text, wrong encoding)
- Missing cleanup (test files not deleted after test, polluting next run)

**Accessibility Test Issues:**
- Wrong ARIA attribute name (typo in `aria-label`, incorrect role value)
- Keyboard event simulation wrong (using wrong key code, not simulating properly)
- Focus assertion failing (element not focusable, focus trap not set up correctly in test)

**Performance Test Issues:**
- Timeout set too low (implementation is slow but within spec, test timeout too aggressive)
- Performance measurement code wrong (not using `performance.now()`, measuring wrong operation)
- Network throttling not applied (test expects throttled conditions but network is fast)

### Implementation Issues (report; do not fix in Step 07)

**General Implementation Issues:**
- Behavior contradicts `requirements.md` / `AC-*`
- Missing output/file section required by plan
- Error messages don't match specification

**UI Implementation Issues:**
- Button/element not rendered (missing from DOM, display:none)
- Element has wrong text content (label mismatch, button text wrong)
- Interactive element not clickable (disabled when should be enabled, z-index issue)
- Form submission doesn't work (event handler not wired, action attribute wrong)

**API Implementation Issues:**
- HTTP status code wrong (returning 500 when should return 200, wrong error code)
- Endpoint not implemented (404 on expected route)
- Response body format wrong (returning JSON when spec says multipart, missing fields)
- Request validation missing (accepting invalid data, no error on bad request)

**Storage Implementation Issues:**
- File not saved to correct location (wrong directory, filename mismatch)
- File content wrong (empty file, corrupted data, wrong encoding)
- File permissions wrong (not readable, not writable)
- Overwrite logic wrong (not replacing existing file, appending instead of overwriting)

**Accessibility Implementation Issues:**
- Missing ARIA attributes (no `aria-label`, missing `role`)
- Keyboard navigation doesn't work (Tab doesn't focus, Enter doesn't activate)
- Focus order wrong (tabbing skips elements, focus trap broken)
- Screen reader text missing (images without alt text, buttons without labels)

**Performance Implementation Issues:**
- Timeout not enforced (request takes > 30s when AC specifies 30s timeout)
- Response too slow (exceeds SLA, e.g., > 3s when spec says < 1s)
- Memory leak (resource usage grows unbounded)
- Network request not optimized (multiple round trips when one would suffice)

## One-iteration policy
- Fix *test issues* first.
- Rerun once (smallest scope).
- If failures are implementation issues, stop and report actionable details.

## What to report for impl issues
- Failing `AC-*`
- Expected vs actual
- Minimal reproduction command (if available)
- Relevant file(s) and location(s)
