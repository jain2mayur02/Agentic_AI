# Design Review

**Project:** PDF Document Upload (Web UI)  
**Jira Ticket:** EPMCDMETST-77260  
**Reviewed artifacts:** requirements.md v2.0, architecture.md

## Meta

- **Verdict:** approve_with_concerns
- **Overall score:** 78/100
- **Date:** 2026-12-08
- **Confidence score:** 82/100
- **Ready for implementation:** true
- **Next review needed:** false
- **Estimated refinement time:** 1-2 hours

### Dimension Scores

| Dimension | Score | Assessment |
|-----------|-------|------------|
| A - Requirements coverage | 84 | Covers every functional and non-functional requirement, with limited ambiguity around accepted PDF MIME values. |
| B - Architectural soundness | 78 | Clear components and boundaries; a browser-only validation responsibility is explicit. |
| C - Assumption challenges | 72 | Identifies MIME and retry concerns, but the success reset behavior remains unspecified. |
| D - Complexity concerns | 82 | The architecture is appropriately small for a single-page upload. |
| E - Alternative approaches | 88 | Major technology and behavior decisions include alternatives and consequences. |
| F - Missing considerations | 64 | Rollback and exact success/reset behavior need implementation-level decisions. |

## Summary

The architecture is implementable and maps all approved requirements to components, data flow, contracts, testing, and migration actions. It correctly removes server-side persistence and fixed retry limits from the proposed behavior.

The design may proceed after two implementation-level concerns are resolved: the accepted PDF MIME value set and the behavior after a successful upload. These do not prevent implementation but must be recorded in the implementation plan and tests.

## Findings

### DR-1

- **Severity:** major
- **Dimension:** A - Requirements coverage / C - Assumption challenges
- **Risk:** Browser MIME values are platform-dependent. Accepting only `application/pdf` may reject legitimate PDFs on some browsers, while accepting too broad a set may not meet the PDF-only requirement.
- **Recommendation:** Enumerate the accepted PDF MIME values in the implementation plan or add an explicit rule that rejects everything except `application/pdf` and document the chosen behavior in tests.

### DR-2

- **Severity:** major
- **Dimension:** F - Missing considerations
- **Risk:** A successful upload may leave the previous file selected, so re-upload behavior could differ by implementation and make replacement/retry state ambiguous.
- **Recommendation:** Decide and test one behavior: either preserve the selected file after success for re-upload or clear selection and disable Upload. The implementation plan should make the choice consistent across UI, retry state, and Playwright tests.

### DR-3

- **Severity:** minor
- **Dimension:** F - Missing considerations
- **Risk:** No explicit HTTP success contract is defined beyond a 2xx response. This could lead to inconsistent success-state handling or accidental dependence on the existing JSON shape.
- **Recommendation:** Define a minimal 2xx response contract for the implementation, if retained, and verify that success rendering derives the filename and timestamp solely from browser state.

### DR-4

- **Severity:** minor
- **Dimension:** F - Missing considerations
- **Risk:** The migration section identifies legacy code but does not require a rollback step if removing storage or CORS breaks a currently deployed client.
- **Recommendation:** Include a scoped implementation rollback: disable or revert only the legacy route/UI changes while preserving unrelated repository files. Add a final smoke check before deleting legacy storage artifacts.

## Positive Aspects

- Every functional requirement and both non-functional requirements has an architectural response.
- Component responsibilities and repository boundaries are clear.
- Browser validation is placed before request construction.
- Repeated retry behavior matches the user's approved clarification.
- The architecture rejects server-side persistence and storage as out of scope.
- Existing v1 conflicts are identified explicitly, including timeout, persistence, and retry behavior.
- ADRs include contexts, decisions, alternatives, and consequences.
- Security risks include untrusted metadata and safe text-only rendering.

## Requirements Coverage

| Requirement | Architectural coverage |
|-------------|------------------------|
| FR-001 / AC-001 | Upload page and file-picker control |
| FR-002 / AC-002 | Single browser `File` replaced on selection |
| FR-003 / AC-003 | `.pdf` extension plus PDF MIME validation |
| FR-004 / AC-004 | Browser size check at 50 MB boundary |
| FR-005 / AC-005 | Multipart XMLHttpRequest POST |
| FR-006 / AC-006 | 2xx success state |
| FR-007 / AC-007 | Filename and Asia/Kolkata timestamp |
| FR-008 / AC-008 | `xhr.upload.onprogress` |
| FR-009 / AC-009 | Network-error Retry control |
| FR-010 / AC-010 | Repeated retries with the same `File` |
| FR-011 / AC-013 | No-file upload validation |
| NFR-001 / AC-011 | Progress updates and 100% state |
| NFR-002 / AC-012 | Single-page in-place UI |

## Architectural Soundness

- The component model is simple and testable.
- The browser controller owns UI state and transfer behavior.
- The Flask service owns only page delivery and multipart reception.
- Repository boundaries do not mix Python and Playwright tooling.
- The no-persistence decision is consistent with the approved requirements.

## Assumption Challenges

- The exact accepted PDF MIME type set is not specified.
- Browser behavior for MIME reporting differs across platforms.
- Success reset behavior is not resolved.
- A browser can impose its own timeout despite no application timeout.
- 50 MB is interpreted consistently as 50 * 1024 * 1024 bytes.

## Complexity Concerns

Vanilla JavaScript and XHR are appropriate for the scope. A framework or chunked upload protocol would add accidental complexity.

## Alternative Approaches

The architecture's fetch, server-only validation, framework, timeout, persistence, and retry alternatives are adequately justified. The MIME enumeration remains the only material alternative that should be fixed during planning.

## Missing Considerations

- Accepted PDF MIME values
- State after successful upload
- Minimal HTTP success response contract
- Rollback step for legacy v1 removal

## Blocking and Recommended Actions

**blocking_issues:** []

**recommended_actions:**

- [SUGGESTED] Resolve DR-1 in the implementation plan and tests.
- [SUGGESTED] Resolve DR-2 in the implementation plan and tests.
- [SUGGESTED] Define DR-3 if the current response shape is part of the implementation contract.
- [SUGGESTED] Include DR-4 rollback and legacy-cleanup safeguards.

## Sign-Off

- **overall_assessment:** approve_with_concerns
- **ready_for_implementation:** true
- **blocking_issues:** []
- **recommended_actions:** DR-1, DR-2, DR-3, DR-4
- **confidence_score:** 82
- **estimated_refinement_time:** 1-2 hours
- **next_review_needed:** false
