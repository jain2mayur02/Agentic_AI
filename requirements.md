# Requirements Document

**Project:** PDF Document Upload (Web UI)  
**Jira Ticket:** EPMCDMETST-77260 — Users can upload a single PDF document through the UI  
**Source:** user-story.md (immutable input; all requirements derive from it)  
**Date:** 2026-12-07  
**Version:** 2.0  
**Status:** APPROVED  
**Supersedes:** Version 1.0 (2026-05-13). Version 1.0 contained requirements not traceable to user-story.md (backend storage, `/upload` endpoint, Flask/FastAPI, 2-minute timeout, WCAG, browser and response-time targets). These are removed here and listed under Out of Scope / Open Questions.

## Overview

As a user, I shall be able to select a single PDF document on the upload page, have it validated, transmit it to the server, and see a confirmation showing the document name and upload timestamp, with progress feedback and retry on network failure. The story's stated purpose is to begin the document processing pipeline; processing itself is out of scope for this story.

## Functional Requirements

### FR-001: Single PDF File Selection [P0]

**Description:** The system shall provide a "Choose File" control on the upload page that opens a file selection dialog allowing the user to select a PDF file.

**Source:** User story AC1 (File Selection); story title ("single PDF document").

**Acceptance Criteria:**
- AC-001: Given the upload page is open, when the user clicks "Choose File", then a file selection dialog opens that allows PDF selection.

---

### FR-002: Single File per Upload [P0]

**Description:** The system shall allow exactly one file to be selected per upload. When a file is already selected and the user selects another file, the new file shall replace the previous selection (Q8, resolved).

**Source:** User story title ("single PDF document") and Notes ("single PDF upload functionality").

**Acceptance Criteria:**
- AC-002: Given the file selection dialog is open, when the user selects files, then the system shall accept only one file; and given a file is already selected, when the user selects another file, then the new file replaces the previous selection.

---

### FR-003: PDF File Type Validation [P0]

**Description:** The system shall reject any selected file that does not have a `.pdf` file extension and a PDF MIME type, and shall display an error when upload is attempted with such a file.

**Source:** User story AC4 (Invalid File Type Validation).

**Acceptance Criteria:**
- AC-003: Given a selected file whose extension is not `.pdf` or whose MIME type is not a PDF MIME type, when the user clicks "Upload", then the error message "Only PDF files are allowed" is displayed and the file is not transmitted to the server.

**Notes:** Validation requires both the `.pdf` file extension and a PDF MIME type (resolved).

---

### FR-004: PDF File Size Validation [P0]

**Description:** The system shall reject any PDF file larger than the 50 MB limit and shall display an error message stating the size restriction when upload is attempted.

**Source:** User story AC5 (File Size Validation).

**Acceptance Criteria:**
- AC-004: Given a PDF file larger than 50 MB is selected, when the user clicks "Upload", then an error message stating the 50 MB size limit is displayed and the file is not transmitted to the server.

**Notes:** The 50 MB limit is confirmed as firm, and a file of exactly 50 MB is accepted. Size is measured using the file size reported by the browser.

---

### FR-005: Upload Transmission [P0]

**Description:** The system shall transmit a selected, valid PDF file to the server when the user clicks "Upload".

**Source:** User story AC2 (File Upload).

**Acceptance Criteria:**
- AC-005: Given a valid PDF file is selected, when the user clicks "Upload", then the file is transmitted to the server.

**Notes:** The story does not specify the server endpoint or transport protocol. These are deferred to architecture.md.

---

### FR-006: Upload Success Message [P0]

**Description:** The system shall display a success message when an upload completes successfully.

**Source:** User story AC2 (File Upload, "with a success message").

**Acceptance Criteria:**
- AC-006: Given the file transmission completes successfully, when the upload finishes, then a success message is displayed.

**Notes:** Success message wording is at the implementer's discretion (Q3, resolved).

---

### FR-007: Upload Confirmation Details [P0]

**Description:** The system shall display the uploaded document name and the upload timestamp when an upload completes.

**Source:** User story AC3 (Upload Confirmation).

**Acceptance Criteria:**
- AC-007: Given a file upload has completed, when the confirmation is shown, then it displays the document name and the upload timestamp in India Standard Time (IST, UTC+05:30).

**Notes:** Time zone is India Standard Time, and the display pattern is at the implementer's discretion (Q3, resolved).

---

### FR-008: Upload Progress Indicator [P1]

**Description:** The system shall display a progress indicator showing the upload percentage in real time while a file is being uploaded.

**Source:** User story AC6 (Upload Progress Indicator).

**Acceptance Criteria:**
- AC-008: Given a file upload is in progress, when the progress indicator is visible, then it shows the upload percentage and updates it in real time.

**Notes:** "Real time" is quantified as a maximum update interval of 1 second in NFR-001 (Q5, resolved).

---

### FR-009: Retry Button on Network Failure [P1]

**Description:** The system shall display a "Retry" button when an upload fails due to a network error.

**Source:** User story AC7 (Retry on Failure).

**Acceptance Criteria:**
- AC-009: Given an upload fails due to a network error, when the error is shown, then a "Retry" button is available.

**Notes:** Error message wording is at the implementer's discretion (Q3, resolved). Failures other than network errors are out of scope (Q6, resolved).

---

### FR-010: Retry Re-attempts Upload [P1]

**Description:** The system shall re-attempt the transmission of the same selected file when the user clicks "Retry", and shall allow repeated retry attempts without a fixed retry limit.

**Source:** Derived from user story AC7 (the "Retry" action).

**Acceptance Criteria:**
- AC-010: Given the "Retry" button is displayed, when the user clicks "Retry", then the same file is transmitted to the server again without requiring a new file selection, and retry remains available after another network failure.

**Notes:** See Assumption A-003. No retry count limit is specified (resolved).

---

### FR-011: No File Selected Error [P1]

**Description:** The system shall display an error message when the user clicks "Upload" without a file selected.

**Source:** Edge case in user story flow; behavior decided by requirements owner (Q7, resolved).

**Acceptance Criteria:**
- AC-013: Given no file is selected, when the user clicks "Upload", then an error message is displayed and no upload request is sent.

**Notes:** Error message wording is at the implementer's discretion (Q3).

---

## Non-Functional Requirements

### NFR-001: Progress Update Responsiveness [P1]

**Description:** The system shall update the displayed upload percentage during transmission at a real-time interval, and shall show 100% when transmission completes.

**Measurable Criterion:** Maximum interval between percentage updates: 1 second (Q5, resolved).

**Acceptance Criteria:**
- AC-011: Given an upload is in progress, when transmission progresses, then the displayed percentage changes at intervals no longer than 1 second and reaches 100% when transmission completes.

---

### NFR-002: Single-Page Upload Flow [P1]

**Description:** File selection, the upload action, progress, and result messages shall all be presented on the upload page without navigating to another page.

**Source:** User story (references an "upload page" and an "intuitive interface"). "Intuitive" is not testable on its own; this measurable form is derived from the story.

**Acceptance Criteria:**
- AC-012: Given the upload page is open, when the user completes an upload, then the file selection control, progress indicator, success or error messages, and retry control are all shown on that same page.

---

## Constraints

1. **File Format:** Only PDF documents are accepted.
2. **File Size:** Maximum 50 MB per file (confirmed firm limit, Q1).
3. **Upload Mode:** One file per upload action.
4. **Story Scope:** Upload and confirmation only. The downstream document processing pipeline named in the story's "SO THAT" clause is not specified here.

## Out of Scope

Not stated in user-story.md. Exclusions for this story (Q6 confirmed; Q10 open):

- Execution of the document processing pipeline after upload
- Server-side validation, server-side storage, and server-acceptance criteria (Q10, not required for this story). Server endpoint definition is deferred to architecture.md.
- Multiple-file or batch upload
- Handling of failures other than network errors (server errors, timeouts, cancellation), confirmed out of scope (Q6)
- Drag-and-drop file selection
- Browser compatibility and WCAG accessibility targets (not stated in the story)

## Traceability Matrix

| User Story Acceptance Criteria | Requirement IDs | Acceptance Criteria IDs | Priority |
|--------------------------------|-----------------|-------------------------|----------|
| AC1: File Selection | FR-001, FR-002 | AC-001, AC-002 | P0 |
| AC2: File Upload (with success message) | FR-005, FR-006 | AC-005, AC-006 | P0 |
| AC3: Upload Confirmation | FR-007 | AC-007 | P0 |
| AC4: Invalid File Type Validation | FR-003 | AC-003 | P0 |
| AC5: File Size Validation | FR-004 | AC-004 | P0 |
| AC6: Upload Progress Indicator | FR-008, NFR-001 | AC-008, AC-011 | P1 |
| AC7: Retry on Failure | FR-009, FR-010 | AC-009, AC-010 | P1 |
| Story title and "intuitive interface" | FR-002, NFR-002 | AC-002, AC-012 | P1 |
| Edge case: Upload with no file selected (Q7) | FR-011 | AC-013 | P1 |

## Assumptions

- **A-001:** The 50 MB limit is a firm limit. Files of exactly 50 MB are accepted, and larger files are rejected.
- **A-002:** Type and size validation run before transmission, so rejected files are never sent to the server.
- **A-003:** "Retry" re-sends the same selected file.
- **A-004:** "Choose File" and "Upload" are the labels of the two user controls.
- **A-005:** "Network error" means loss of connectivity or a failed connection to the server. Other failure types are not covered by this story.

## Edge Cases (to be confirmed)

- File exactly 50 MB in size: accepted.
- Non-PDF file renamed with a `.pdf` extension or declared with a non-PDF MIME type: rejected because both checks are required.
- Zero-byte or corrupt PDF: behavior not specified.
- Upload clicked with no file selected: error displayed (FR-011, Q7 resolved).
- A second file selected after a first file: the new file replaces the first (FR-002, Q8 resolved).
- Progress reaches 100% but the server then rejects the file: out of scope (Q6).

## Backward Compatibility

user-story.md references no existing behavior. The feature is additive. Verdict: no breaking changes identified.

## Dependencies

None identified in user-story.md. Server-side dependencies are determined in architecture.md.

## Glossary

- **PDF:** Portable Document Format.
- **MIME Type:** Multipurpose Internet Mail Extensions type identifier.
- **Progress Indicator:** Visual feedback showing the upload percentage.
- **Network Error:** Loss of connectivity or failed connection between the browser and the server (see A-005).

## Open Questions

No unresolved requirements remain.

- **Q1 (size limit):** RESOLVED: 50 MB is a firm limit and the boundary is inclusive (A-001).
- **Q2 (type validation):** RESOLVED: Validation requires both a `.pdf` extension and a PDF MIME type.
- **Q3 (messages):** PARTIAL: Success and error message wording are at the implementer's discretion (resolved). Time zone is India Standard Time, IST, UTC+05:30 (resolved). Display pattern is at the implementer's discretion, shown in IST (resolved).
- **Q4 (retry):** RESOLVED: repeated retries are allowed with no fixed retry limit.
- **Q5 (progress):** RESOLVED: maximum interval of 1 second between progress updates (NFR-001).
- **Q6 (failure scope):** RESOLVED: Server errors (4xx/5xx), timeouts, and user cancellation are out of scope for this story.
- **Q7 (empty submit):** RESOLVED: an error message is displayed when "Upload" is clicked with no file selected (FR-011).
- **Q8 (replacement):** RESOLVED: yes, a newly selected file replaces the previous selection (FR-002).
- **Q9 (priority):** RESOLVED: priorities are as assigned in this document, per the flow.
- **Q10 (server side):** RESOLVED: Server-side validation, storage, and server-acceptance criteria are not required for this story.

---

**Document Status:** APPROVED by user. Resolved: firm 50 MB limit, PDF extension plus PDF MIME type validation, re-selection and repeated retry behavior, and IST timestamps.  
**Next Phase:** Architecture Design (architecture.md)
