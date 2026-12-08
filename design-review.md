# Design Review

**Project:** PDF Document Upload Web Interface  
**Jira Ticket:** EPMCDMETST-39200  
**Review Date:** 2026-12-07  
**Reviewer:** SDLC Design Review Agent (Step 03)  
**Artifacts Reviewed:**
- `user-story.md` (source of truth)
- `requirements.md` (v2.0, approved, commit 6295611)
- `architecture.md` (v2.0 DRAFT)

**Supersedes:** design-review v1.0 (2026-05-13), which assessed requirements v1.0 and architecture v1.0. Its findings (MIME library choice, filename sanitization, WCAG, 120 s timeout) no longer apply.

---

## Meta

| Field | Value |
|-------|-------|
| Verdict | `approve_with_concerns` |
| Overall score | 76/100 |
| Date | 2026-12-07 |
| Critical findings | 0 |
| Major findings | 5 (DR-01 to DR-04 blocking) |
| Minor findings | 10 |
| ready_for_implementation | false |
| Confidence | 80/100 |

---

## Summary

The architecture is coherent, traces every FR and NFR in requirements.md v2.0 to a design element, and respects the `dev/` and `test-automation/` boundary. It should not move to impl-plan.md yet. Four blocking issues remain:

- **DR-01 and DR-04** need decisions from the requirements owner: how zero-byte files behave, and whether a stalled upload is covered by the 1-second bound in NFR-001.
- **DR-02 and DR-03** need architecture corrections: the retry bound is nominal as written, and ADR-005's "writes nothing to disk" is false in a way the planned test cannot detect.

No finding is Critical. The verdict is approve_with_concerns: every dimension scores 50 or above and no finding is Critical. It is not approve, because Scalability scores 60 and four blocking items are open.

---

## Findings

Severity: Critical / Major / Minor. "Blocking" means the item must be resolved before impl-plan.md is finalized.

### Major

#### DR-01: Zero-byte PDF is reported as success by default [MAJOR, blocking]
- **Dimension:** A, C
- **Requirement:** FR-003, FR-006; requirements Edge Cases ("Zero-byte or corrupt PDF: behavior not specified"); OQ-3.
- **Risk:** The architecture decides, without a requirement, that an empty file is a successful PDF upload. The downstream pipeline is the reason the upload exists, and an empty file will fail there. Rejecting empty files adds a rule beyond Q2 (extension-only validation), so this is a requirements decision.
- **Recommendation:** Raise a new requirements question. Options: (a) reject zero-byte files in the browser with a new message, which is a requirements change; (b) accept them and record that as a deliberate choice. The architecture records the owner's answer. Replace the OQ-3 default ("transmitted and reported as success") with "pending requirements decision."

#### DR-02: Retry bound applies per selection and its reset paths are undefined [MAJOR, blocking]
- **Dimension:** B, C, F
- **Requirement:** FR-009, FR-010, Q4; goal G5.
- **Risk:**
  1. The counter resets on `change`. Browsers do not fire `change` when the same file is re-picked, so after a terminal failure the user cannot resend that file without choosing another first. The state table gives no path for this.
  2. A dialog cancel or clear can fire `change` with zero files. The Browser Contract does not say whether this resets the counter or the selection. If it resets the counter, a user can retry without limit: choose, fail, cancel, repeat.
  3. Choosing a file again starts a new budget. The bound applies within one selection only, so G5 is nominal.
- **Recommendation:**
  1. Ask the requirements owner whether Q4 limits retries per file (keyed on name, size and `lastModified`; reset only on success or on a different file) or per selection. Rename G5 to match the answer.
  2. Define a zero-file `change` as a no-op: keep the selection and the counter.
  3. Define same-file re-selection: clear `input.value` before calling `click()` so a re-pick fires `change`, and state whether that resets the counter (per the answer to item 1).
  4. Add these transitions to the state table.

#### DR-03: "Writes nothing to disk" is inaccurate, and the planned test cannot detect the actual write [MAJOR, blocking]
- **Dimension:** B, F
- **Requirement:** Q10; ADR-005; Security item 1; Testing Strategy (Python).
- **Risk:** Werkzeug's default stream factory spools request bodies above 500 KB to a `SpooledTemporaryFile`, which rolls over to a file in the OS temp directory. A 50 MB PDF is therefore written to disk during parsing and removed when the request ends. The planned test scans only the working directory, so it passes even though the claim is untrue. The transient write is probably acceptable, but the architecture must say so, and Q10 ("no server-side storage") needs an explicit note.
- **Recommendation:** Reword ADR-005 and Security item 1 to "no persistent storage; the request body may be spooled to the OS temp directory during parsing and removed when the request ends." Change the test to snapshot both the working directory and the temp directory before and after a request, and assert no residue. Add R-10 to the risk register. Confirm the spool behavior for the Werkzeug version pinned in `dev/requirements.txt` before relying on it.

#### DR-04: NFR-001 is not met for a stalled transfer, but the architecture says it is [MAJOR, blocking]
- **Dimension:** A, C
- **Requirement:** NFR-001, AC-011, FR-008, Q5.
- **Risk:** Quality Attributes says the 1-second target is "met" by native events. ADR-003 and R-02 concede that a stalled connection emits no progress events, so the percentage can freeze indefinitely (ADR-004 sets no timeout). AC-011 is conditioned on "when transmission progresses", which may exclude stalls. NFR-001 says "during transmission" with no such condition. The architecture cannot resolve this on its own.
- **Recommendation:** The requirements owner states whether a stall is covered by the 1-second bound. If yes, the requirement needs a non-percentage stall indicator, which is new scope and needs approval. If no, requirements add that condition explicitly. Either way, replace the unqualified "met" in Quality Attributes with the qualified statement.

#### DR-05: Verification design for NFR-001 and FR-007 can pass without proving the property [MAJOR, non-blocking]
- **Dimension:** F (testability), B
- **Requirement:** NFR-001 / AC-011; FR-007 / AC-007.
- **Risk:**
  1. "Chromium CDP network throttling, or a delayed route" are presented as alternatives. A delayed route does not throttle the browser's upload stream, so it cannot demonstrate a 1-second cadence. A test that passes that way proves nothing.
  2. The IST check compares against "Asia/Kolkata formatting". If the expected string is computed with the same `Intl` call the implementation uses, the test is tautological.
  3. The 52,428,800-byte boundary test sends 50 MB through the full stack in the main suite, which increases run time and flakiness.
- **Recommendation:**
  1. Specify CDP `Network.emulateNetworkConditions` (upload throughput) as the only throttling method. Pass rule: the largest gap between successive percentage values in the DOM is at most 1,000 ms, sampled with a MutationObserver. Drop the delayed-route option.
  2. Fix the browser clock with Playwright's clock API and compare against a literal expected string.
  3. Put the 50 MB tests in a separate Playwright project or tag.

### Minor

#### DR-06: ADR-008 and ADR-009 disagree on server-side size checks; a 413 may be reported as a network error [MINOR]
- ADR-008 says the service performs "no content, type, or size validation", but ADR-009 rejects oversize requests with a 413. OQ-1 asks the same question.
- Decision: keep the ceiling. Q10 excludes validation, not resource limits, so there is no conflict. Reword ADR-008 to say the service performs no content or type validation and enforces only the transport ceiling of 53,477,376 bytes (52,428,800 + 1,048,576).
- Risk: Werkzeug can reject before reading the body. A browser may then report the closed connection as an XHR `error`, which the state table maps to NetworkFailed with a Retry button. Retrying an oversize file would fail again. Reaching this path requires bypassing client validation.
- Recommendation: Document this path. Confirm how the pinned Werkzeug version enforces the limit for bodies without `Content-Length`.

#### DR-07: The "every response is JSON" rule conflicts with Flask's default error pages [MINOR]
- The HTTP Contract says every response is JSON. Flask returns HTML for default 404, 405, 413 and 500 responses, and `GET /static/<asset>` is listed with a 404.
- Recommendation: Register JSON error handlers in `create_app()`, or narrow the rule to `POST /upload`.

#### DR-08: The file-extension rule is undefined for edge-case names [MINOR]
- ADR-008 says "final dot-separated suffix". That leaves `.pdf` (no base name), `report.` (trailing dot), `REPORT.PDF` and names with trailing spaces undefined.
- Recommendation: Define the rule explicitly: at least one character before the final dot, and the suffix equals `pdf` case-insensitively. Decide `.pdf` explicitly and add it to the Playwright validation cases.

#### DR-09: `lengthComputable: false` has no defined behavior [MINOR]
- AC-008 requires a percentage. ADR-003 and the Browser Contract update the percentage only when `lengthComputable` is true. With a `File` body this is normally true, but the architecture does not say what the user sees otherwise.
- Recommendation: Define the fallback (an indeterminate indicator, no percentage) and state that AC-008 is not met in that case, or accept it with a stated reason.

#### DR-10: Component 2 mixes responsibilities, and validation and state logic have no unit-level test [MINOR]
- Component 2 owns the state machine, validation, transport, retry budget and message mapping. Quality Attributes says "each module has one responsibility." ADR-010 excludes Node tooling from `dev/`, so the Playwright suite is the only check on validation and state logic.
- Recommendation: Either correct the Quality Attributes claim, or split pure validation into its own file. In either case, add a Playwright case for each row of the state table.

#### DR-11: No logging or observability is specified [MINOR]
- A 500 or an unexpected 413 leaves no trace.
- Recommendation: Log method, path, status and byte count per request through the standard library logger. Never log the file name, and never return a stack trace.

#### DR-12: The R-01 test name containing `<` cannot exist on disk on Windows [MINOR]
- The repository runs on win32. NTFS forbids `< > : " / \ | ? *` in file names, so the planned R-01 test cannot use a real file named with `<img>`.
- Recommendation: Specify that the test supplies the name through an in-memory payload (`setInputFiles({ name, mimeType, buffer })`), and confirm on the first run that the page shows the name unchanged.

#### DR-13: DNS rebinding is not considered; R-08 understates local exposure [MINOR]
- A page that rebinds its hostname to 127.0.0.1 becomes same-origin with the service and can read responses, not just send a cross-site POST. Impact is low, since responses carry no data and nothing persists, but the mitigation is cheap.
- Recommendation: Add a Host-header allow-list (`127.0.0.1:5000`, `localhost:5000`) as a mitigation for R-08, or record the risk as accepted with reasons.

#### DR-14: One Migration row is stale [MINOR]
- Verified present: `dev/app.py`, `dev/config.py`, `dev/validators.py`, `dev/storage.py`, both v1 test modules, `dev/static/*`, `dev/requirements.txt`, and eight `test-automation/tests/*.spec.ts` files. The `dev/upload/` row is wrong: that directory does not exist in the repository.
- Recommendation: Remove the `dev/upload/` row, or mark it "not present; nothing to delete." Keep the confirmation gate for real deletions.

#### DR-15: The state table does not define the Upload button in every state [MINOR]
- ADR-007 says Upload is disabled after failure. The table is silent about Upload after a Validation error and after Succeeded.
- Recommendation: Add an "Upload enabled" column. After Succeeded, Upload stays disabled until a new file is chosen.

### Observations (no action on the architecture)
1. Requirements ID order: FR-011 traces to AC-013, while NFR-001 and NFR-002 use AC-011 and AC-012. Traceability is correct, but the numbering is confusing. Consider renumbering in requirements v2.1.
2. The Flask choice is the minimum needed to make "transmit to the server" testable. ADR-001's alternatives are fair.
3. The Migration section correctly gates every deletion on user confirmation.

---

## Requirements Coverage

Every requirement ID has an architectural element. Seven have no open issue; six are qualified by a finding. All AC-001 to AC-013 appear in the Requirements Traceability table.

| Req | Architecture element | Status | Finding |
|-----|----------------------|--------|---------|
| FR-001 | Choose File button, hidden input | Covered | none |
| FR-002 | `change` handler replaces selection | Qualified | DR-02 (reset paths) |
| FR-003 | Extension check and message | Qualified | DR-08 (edge names) |
| FR-004 | Size check, inclusive 52,428,800 bytes | Covered | none (arithmetic verified) |
| FR-005 | XHR `POST /upload`, field `file` | Covered | none |
| FR-006 | 2xx success state | Covered | none |
| FR-007 | Browser timestamp, IST | Qualified | DR-05 (test) |
| FR-008 | `xhr.upload` progress | Qualified | DR-09 |
| FR-009 | NetworkFailed state, Retry | Covered | none |
| FR-010 | Retry re-sends held `File` | Qualified | DR-02 |
| FR-011 | Empty-selection branch | Covered | none |
| NFR-001 | Progress cadence | Qualified | DR-04, DR-05 |
| NFR-002 | Same-page flow | Covered | none |

## Architectural Soundness (Dimension B)
- **Boundaries:** clean. `dev/` holds Python and static assets; `test-automation/` holds TypeScript. Playwright never imports Python, and no Node tooling enters `dev/`.
- **Data flow:** the state table, sequence diagrams and Browser Contract agree except for DR-02 and DR-15.
- **Coupling:** client and server share only the `POST /upload` contract. The server is stateless.
- **Testability:** see DR-05 and DR-10.

## Assumption Challenges (Dimension C)

| Assumption | If wrong | Finding |
|------------|----------|---------|
| Progress events keep flowing while bytes move | Stalls freeze the indicator | DR-04 |
| A zero-byte file is a valid upload | Pipeline fails on empty input | DR-01 |
| The retry bound is per selection | The bound is bypassable | DR-02 |
| Werkzeug writes nothing to disk | The body is spooled to the temp dir | DR-03 |
| An XHR `error` always means a network failure | A 413 closed early looks like one | DR-06 |
| Flask default error pages are acceptable | Breaks the JSON contract | DR-07 |
| The client clock is roughly correct | Timestamp can be wrong | R-06 (accepted) |

## Complexity Concerns (Dimension D)
- Essential complexity (progress, retry state, validation) is inherent to the requirements.
- The Flask app factory and the separate `config.py` add modest accidental complexity. The factory is what makes Flask test-client tests straightforward, so keep it.
- Splitting the frontend into three files is proportionate.
- No simplification is required. DR-10 is the only structural concern.

## Alternative Approaches (Dimension E)
- Every ADR (001 to 010) records at least one alternative. This is a strength.
- Undocumented: the Werkzeug spool behavior (DR-03). The alternative of a custom stream factory that never touches disk should be recorded, even if rejected.

## Missing Considerations (Dimension F)
- **Errors:** JSON error handlers (DR-07) and 413 behavior (DR-06).
- **Observability:** DR-11.
- **Security:** DR-03 and DR-13. Path safety, `textContent` rendering and the no-secrets position are sound.
- **Rollback:** not stated. Because nothing persists, rollback is a revert of the feature commit. State this in the architecture.
- **Concurrency:** single-user local service. The load assumption is not stated (see Scalability).

## Open Questions: Responses

| OQ | Architecture default | Review decision |
|----|---------------------|-----------------|
| OQ-1 transport ceiling | Keep as resource guard | Agree. Not in conflict with Q10. Reword per DR-06. |
| OQ-2 persistence | No persistence | Close as "no." Q10 already resolved this. Note DR-03's wording. |
| OQ-3 zero-byte | Transmit and report success | Not an architecture decision. Escalate (DR-01). Do not keep this default. |
| OQ-4 retry count | Two total transmissions | Agree on the count. The scope question is DR-02. |
| OQ-5 terminal failure | Re-select required | Agree. The re-select path needs the DR-02 fix. |
| OQ-6 endpoint and port | `POST /upload`, `127.0.0.1:5000` | Accept as design defaults. They are not requirements. |

## Risk Assessment

| ID | Architecture risk | Reviewer rating | Comment |
|----|-------------------|-----------------|---------|
| R-01 | Unsafe file-name rendering | Adequate | Test needs an in-memory name (DR-12) |
| R-02 | Stalled progress misses the 1 s bound | Inadequate | Requirements decision (DR-04) |
| R-03 | Hung upload stays in Uploading | Adequate | Accepted under Q6; user reloads |
| R-04 | Zero-byte file transmitted | Inadequate | Requirements decision (DR-01) |
| R-05 | Duplicate on retry (future pipeline) | Adequate | Downstream idempotency required |
| R-06 | Client clock wrong | Adequate | Accepted |
| R-07 | Duplicate 50 MB constant | Adequate | Boundary test pins both |
| R-08 | Cross-site POST | Partial | DNS rebinding omitted (DR-13) |
| R-09 | Renamed non-PDF accepted | Adequate | Per Q2 |

New risks identified by this review:

| ID | Risk | Impact | Likelihood | Mitigation |
|----|------|--------|-----------|------------|
| R-10 | Request body spooled to OS temp dir | Low | High (any upload above 500 KB) | Reword and test temp dir (DR-03) |
| R-11 | Retry budget bypassed by re-selection or cancel | Medium | Medium | DR-02 |
| R-12 | Early 413 reported as network error, Retry offered | Low | Low (bypass only) | DR-06 |

## Recommendation

**Verdict: approve_with_concerns.** Basis: no Critical finding, and every dimension scores 50 or above. Not approve: Scalability is 60 and four blocking items are open.

**Ready for implementation: false.** Finalize impl-plan.md only after the blocking items close.

Sequence:
1. [CRITICAL] Requirements owner decides DR-01 (zero-byte), DR-02 (retry scope) and DR-04 (stall within NFR-001). Record in requirements v2.1, with user approval.
2. [CRITICAL] Architecture v2.1 corrects DR-02 (reset paths, button states), DR-03 (spool wording and test) and DR-06 (ADR-008 wording). Closes OQ-2 and OQ-4 as recorded above.
3. [SUGGESTED] Fold DR-05 and DR-07 to DR-15 into architecture v2.1 or into impl-plan.md tasks.
4. Focused re-review of DR-01 to DR-04 and the changed ADRs.

"[CRITICAL]" here marks an action required before impl-plan.md. It does not mean a Critical-severity finding.

## Design Quality Assessment

| Dimension | Score | Rationale |
|-----------|-------|-----------|
| Clarity | 85 | Explicit boundaries, state table and contracts. Minor contradiction between ADR-008 and ADR-009. |
| Completeness | 72 | All FR/NFR traced. Reset paths, zero-byte and stall behavior left open. |
| Soundness | 70 | XHR and browser-side validation are right. The spool claim and the retry bound are wrong. |
| Simplicity | 88 | One runtime dependency, no build step, vanilla JS. |
| Scalability | 60 | Per-request 50 MB body and load assumptions are not stated. Growth is out of scope, but the limits should be stated. |
| Maintainability | 78 | Clear repo split and migration. Duplicate 50 MB constant (R-07); mixed controller responsibilities (DR-10). |

**Overall: 76/100** (mean 75.5, rounded).

## Positive Aspects
- Full traceability from every FR and NFR to a design element and a test.
- Every ADR records alternatives.
- Browser validation runs before any request is built (A-002).
- File names render with `textContent` only.
- Clean Python/TypeScript boundary and explicit migration gates.
- Numbers check out: 50 MiB = 52,428,800 bytes; ceiling = 53,477,376 bytes.
- Playwright base URL matches the 127.0.0.1 bind address, avoiding the IPv6 `localhost` mismatch.
- v1 scope (MIME, WCAG, 120 s timeout) is removed explicitly rather than carried silently.
- v1 artifacts named in the Migration section were checked against the repository: they exist, apart from the DR-14 row.

## Sign-Off

- **Verdict:** approve_with_concerns
- **Overall score:** 76/100
- **Critical findings:** 0
- **Major findings:** 5 (DR-01 to DR-05)
- **Minor findings:** 10 (DR-06 to DR-15)
- **Blocking issues:**
  - DR-01: zero-byte default needs a requirements decision.
  - DR-02: retry bound is nominal; reset paths undefined.
  - DR-03: "writes nothing to disk" is false; the test cannot detect it.
  - DR-04: stall case under NFR-001 needs a requirements decision.
- **confidence_score:** 80
- **estimated_refinement_time:** 3–5 hours
- **next_review_needed:** true
- **ready_for_implementation:** false

Reviewed read-only. No source artifact (`user-story.md`, `requirements.md`, `architecture.md`) was modified.









