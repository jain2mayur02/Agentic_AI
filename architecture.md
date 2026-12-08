# Architecture Document

**Project:** PDF Document Upload (Web UI)  
**Jira Ticket:** EPMCDMETST-77260  
**Source:** [requirements.md](requirements.md) v2.0  
**Status:** DRAFT - pending design review

## Goals

| Goal | Mapped requirements | Architectural response |
|------|---------------------|------------------------|
| G1: Reject invalid files before transmission | FR-003, FR-004, FR-011, A-002 | Browser validation checks `.pdf` extension, PDF MIME type, 50 MB limit, and selected-file presence before building a request. |
| G2: Show real-time progress | FR-008, NFR-001 | XMLHttpRequest upload events update progress; updates occur no more than one second apart and the final state is 100%. |
| G3: Keep the flow on one page | NFR-002 | Single HTML page with in-place selection, progress, success, error, and retry controls. |
| G4: Confirm the uploaded document | FR-006, FR-007 | The browser shows the selected file name and a timestamp formatted in Asia/Kolkata (IST, UTC+05:30). |
| G5: Preserve the same file across retries | FR-009, FR-010 | Retrying reuses the existing browser `File` object and remains available after another network failure. |

## Proposed Solution

### Component Model

```mermaid
flowchart LR
    U[User / Browser] --> P[Upload Page<br/>dev/static]
    P --> C[Upload Controller<br/>dev/static/upload.js]
    C -->|"Client validation"| V[File Validator]
    C -->|"multipart POST /upload"| S[Flask HTTP Service<br/>dev/app.py]
    S -->|"Read request / send 200"| C
    T[Playwright Suite<br/>test-automation] -->|"Browser interactions"| P
    T -->|"HTTP verification"| S
```

### Components

**Component 1 - Upload Page**

- Location: `dev/static/index.html`, `dev/static/styles.css`
- Responsibility: Render the file picker, one selected-file name, upload action, progress indicator, messages, and retry action.
- Interface: Browser DOM events and DOM text updates.
- Boundary: No validation or upload logic.

**Component 2 - Upload Controller**

- Location: `dev/static/upload.js`
- Responsibility: Hold the one selected `File`, validate it, transmit it with XMLHttpRequest, show progress, format IST timestamps, and resend the same object on retry.
- Interface: Browser `File` API and `POST /upload` multipart request.
- Boundary: Use text-only DOM rendering and clear previous upload state before replacement.

**Component 3 - HTTP Service**

- Location: `dev/app.py`, `dev/config.py`
- Responsibility: Serve the upload page and static assets, receive a multipart field named `file`, and return a success response. It does not add an application-level upload timeout and does not persist uploaded files.
- Interface: `GET /`, `GET /<static assets>`, and `POST /upload`.
- Boundary: Server-side validation and storage are out of scope.

**Component 4 - Verification Suite**

- Location: `test-automation/`
- Responsibility: Exercise UI and browser behavior with Playwright and TypeScript, including exact 50 MB, invalid extension, invalid MIME type, replacement, progress, success, network failure, repeated retry, and no-selection cases.
- Boundary: Does not import Python modules or place Python tooling in `test-automation/`.

## Repo Boundaries

| Path | Owner | Contents |
|------|-------|----------|
| `dev/` | Python/HTML/CSS/JavaScript | Flask app, configuration, static upload UI, Python unit tests |
| `test-automation/` | TypeScript | Playwright configuration, fixtures, and specs |
| Repository root | Documentation | Requirements, architecture, design review, implementation plan |

Existing code under `dev/` and tests under `test-automation/` are retained where compatible. Stale v1 behavior must be migrated rather than extended.

## Data Flow

### Happy Path

1. The user opens `GET /`.
2. The user activates "Choose File"; the browser allows one PDF-selection candidate.
3. The browser stores the selected `File`. Selecting another file replaces the previous selection.
4. Upload validates the file extension, MIME type, size, and presence.
5. A valid file is sent as multipart field `file` through XMLHttpRequest.
6. `xhr.upload.onprogress` updates the displayed percentage.
7. A successful HTTP 2xx response records the browser timestamp in IST and displays the file name and success message.

```mermaid
sequenceDiagram
    actor User
    participant UI as Upload Page
    participant JS as Upload Controller
    participant Flask as Flask Service
    User->>UI: Choose File
    UI->>JS: selected File
    User->>UI: Upload
    JS->>JS: Validate extension + MIME + size
    JS->>Flask: POST /upload multipart file
    Flask-->>JS: 2xx
    JS-->>UI: success + filename + IST timestamp
```

### Validation Failure

- A missing file, invalid extension, invalid MIME type, or file larger than 50 MB prevents any `POST /upload`.
- The exact invalid-type message is "Only PDF files are allowed".
- Size messages shall state the 50 MB limit.
- No file selected shall display an error and send no request.

### Network Failure and Retry

1. An XMLHttpRequest transport `error` shows the network failure and Retry control.
2. Retry sends the same `File` object again.
3. After another transport failure, Retry remains available; repeated retries are allowed.
4. Selecting a new file replaces the failed file and clears stale retry state.

Server HTTP failures, user cancellation, and browser-imposed transfer timeouts are out of scope for a dedicated retry rule.

## Contracts

### Browser Contract

| Input or output | Contract |
|-----------------|----------|
| Selected file | Exactly one browser `File` in memory |
| Type validation | Case-insensitive `.pdf` extension and a PDF MIME type; both must pass |
| Size validation | `file.size <= 50 * 1024 * 1024` |
| Upload request | `POST /upload`, `multipart/form-data`, field name `file` |
| Progress | Percentage 0-100; update interval no longer than one second |
| Success | File name plus timestamp formatted for `Asia/Kolkata` |

### HTTP Contract

| Route | Request | Success response | Error boundary |
|-------|---------|------------------|----------------|
| `GET /` | No body | HTML upload page | Browser transport handling |
| `POST /upload` | Multipart field `file` | 2xx with JSON receipt | Network failures trigger Retry |

The response JSON shape is an implementation detail of the current Flask service and shall not be used to determine the browser timestamp or file name.

### Error Handling

- All untrusted file metadata is treated as browser-provided input.
- The browser prevents invalid and over-limit transmissions.
- The service does not expose filesystem paths or sensitive error details.
- Network errors retain the selected file and expose Retry.
- The UI never inserts file names as HTML.

## Technology Choices

| Area | Choice | Rationale |
|------|--------|-----------|
| Web runtime | Flask under `dev/` | Minimal HTTP service for a page and one multipart route |
| Frontend | HTML, CSS, ES2020 JavaScript | No build chain and a small single-page surface |
| Upload transfer | XMLHttpRequest | Provides browser upload progress events |
| Browser tests | Playwright with TypeScript | Existing SDLC verification tooling |
| Python tests | pytest | Existing unit-test framework under `dev/` |

## Decisions (ADRs)

### ADR-001: Browser-first validation

**Context:** FR-003 and FR-004 require invalid files not to be transmitted.

**Decision:** Validate extension, MIME type, and size in the browser before constructing the upload request.

**Alternatives:**
1. Server-only validation: rejected files may already leave the browser, violating A-002.
2. Validation in both browser and server: stronger but would introduce server-side validation that requirements Q10 excludes.

**Consequences:** The browser is the enforcement point. It is not a security boundary; a future server owner may add independent validation if server-side protection becomes in scope.

### ADR-002: XMLHttpRequest for upload progress

**Context:** FR-008 and NFR-001 require observable upload progress.

**Decision:** Use `XMLHttpRequest.upload.onprogress`.

**Alternatives:**
1. Fetch request without cross-browser upload progress: no standard upload percentage API.
2. Chunked upload protocol: adds protocol, server state, and requirements outside scope.

**Consequences:** Progress callbacks update the existing progress element and end at 100% after request-body completion.

### ADR-003: No application timeout

**Context:** Requirements resolve timeouts as out of scope.

**Decision:** Do not set `xhr.timeout` or an application-specific Flask request timeout.

**Alternatives:**
1. Retain a 120-second timeout: invents a requirement and changes existing behavior.
2. Add a configurable timeout: creates configuration and test cases not derived from requirements.

**Consequences:** Browser or transport behavior outside this app remains browser/platform dependent.

### ADR-004: No server-side file persistence

**Context:** Requirements explicitly exclude server-side storage and server-acceptance criteria.

**Decision:** The current Flask route shall accept the multipart request and return a success response without writing to `dev/upload/`.

**Alternatives:**
1. Preserve disk storage: conflicts with Q10 and increases security and cleanup concerns.
2. Store in memory temporarily: unnecessary state and not required for a success receipt.

**Consequences:** Existing `storage.py` and `dev/upload/` are legacy artifacts to remove or isolate from the active route. No downstream processing is triggered.

### ADR-005: Repeated retry of the same browser file

**Context:** FR-010 requires re-attempting the same file and allows repeated retries.

**Decision:** Every Retry action uses the retained `File` object and issues another POST.

**Alternatives:**
1. Fixed one-retry budget: conflicts with the user's approved clarification.
2. Require re-selection before retry: conflicts with FR-010.

**Consequences:** Repeat network failures keep the same Retry control visible. Replacement by a new selection clears retry state.

### ADR-006: IST timestamps in the browser

**Context:** FR-007 requires the confirmation timestamp in IST.

**Decision:** Capture the browser timestamp when the success response arrives and format it with `Asia/Kolkata`.

**Alternatives:**
1. Use the server clock: may not be configured for IST and would add server timestamp semantics.
2. Render UTC: does not satisfy IST.

**Consequences:** DST is not applicable for Asia/Kolkata. The exact display format is not fixed.

### ADR-007: Vanilla frontend

**Context:** The UI is a small single-page upload flow.

**Decision:** Keep HTML, CSS, and JavaScript without a frontend framework or build step.

**Alternatives:**
1. React plus Vite: requires Node tooling under or adjacent to `dev/`, mixing repository concerns.
2. Server-rendered Jinja plus form POST: cannot provide standard real-time upload progress.

**Consequences:** Playwright locates stable labels and roles rather than framework-specific structures.

## Testing Strategy

### Python / Unit Targets

- Extension validation: `.pdf` accepted, case variants accepted, non-PDF rejected.
- MIME validation: PDF MIME accepted, mismatched MIME rejected.
- Boundary size: exactly 50 MB accepted; over 50 MB rejected.
- Missing file: error and no storage.
- Flask `GET /` and `POST /upload` behavior.

### Browser Targets

- File dialog opens with one-file selection.
- Valid PDF reaches the server once.
- Invalid extension and MIME prevent the request.
- Exactly 50 MB succeeds at browser and HTTP boundaries; 50 MB + 1 byte fails.
- Replacement clears the previous selected file.
- Progress reaches 100% and success shows name plus IST timestamp.
- Network failure shows Retry; repeated Retry sends the same file.
- Upload clicked without a selection shows an error.

## Security Considerations

- Browser file name and MIME type are untrusted metadata.
- File names shall be rendered with text-only DOM APIs.
- The multipart endpoint shall avoid persistent storage and directory traversal.
- No secrets, credentials, or environment tokens belong in the frontend or source.
- The existing Flask CORS configuration is unnecessary for same-origin use and shall be removed unless a future requirement introduces cross-origin access.
- Least privilege: the service only needs read access to the delivered form and static assets.

## Risks

| ID | Risk | Mitigation |
|----|------|------------|
| R-01 | Browser MIME values vary or are missing | Require both `.pdf` and a PDF MIME type as approved; test browser-specific MIME results. |
| R-02 | Upload progress events are sparse or browser-imposed | Use native events; verify at least 0% to 100%; do not invent progress semantics. |
| R-03 | Existing v1 code continues to store or retry incorrectly | Migration plan removes timeout/persistence/restricted retry behavior and maps each change to acceptance criteria. |
| R-04 | 50 MB size semantics differ across units | Implement browser and server boundary comparisons consistently using bytes; 50 MB = 50 * 1024 * 1024 bytes. |
| R-05 | Timestamp display varies by locale | Format explicitly for `Asia/Kolkata` and test the offset and suffix. |

## Backward Compatibility and Migration

This feature is additive in the documented story, but current v1 code is behaviorally incompatible:

- Remove `UPLOAD_TIMEOUT` and `xhr.timeout`.
- Remove fixed retry limits and retain Retry after repeated network failures.
- Remove server-side persistence and `save_file` calls from the upload route.
- Align type validation to both extension and MIME type.
- Replace stale success rendering with file name plus IST timestamp.
- Legacy `dev/storage.py` and `dev/upload/` data are not used by the upload flow and may be removed in implementation only if the implementation plan approves cleanup.

No data migration or public API migration is required for a deployed storage-free version.

## Open Questions

No requirements-level open questions remain. Implementation questions that must be resolved in the implementation plan or design review are:

- OQ-1: Which PDF MIME type values should be accepted besides `application/pdf`? The approved requirement says a PDF MIME type but does not enumerate alternatives.
- OQ-2: Does the browser need to preserve the selected file after a successful upload for re-upload, or should success reset selection?
- OQ-3: Should the existing `dev/upload/` directory and storage module be deleted or left as legacy code?
