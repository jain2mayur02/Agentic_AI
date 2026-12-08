# Architecture Document

**Project:** PDF Document Upload (Web UI)  
**Jira Ticket:** EPMCDMETST-39200 — Users can upload a single PDF document through the UI  
**Source:** requirements.md v2.0 (derived from user-story.md)  
**Date:** 2026-12-07  
**Version:** 2.0  
**Status:** DRAFT — pending design review (design-review.md)  
**Supersedes:** Version 1.0 (2026-05-13). v1.0 was derived from requirements v1.0 and contains designs that are not traceable to the approved v2.0 requirements (server-side MIME validation, server-side file storage in `upload/`, `/upload` endpoint with 120 s timeout, CORS, WCAG tooling). Those items are removed here. Existing `dev/` artifacts built from v1.0 are addressed in "Migration and Blast Radius".

## Executive Summary

A single-page web upload form, served by a small Python (Flask) process under `dev/`, lets a user pick one PDF, validates it in the browser (extension `.pdf`, size ≤ 52,428,800 bytes), transmits it to the server with XMLHttpRequest (which provides upload progress events), and shows a success confirmation with the file name and an IST timestamp. At most one user-initiated retry is offered on network failure. The server accepts the upload and does not persist it, because server-side storage and server-side validation are explicitly out of scope (requirements Q10). Verification is a Playwright + TypeScript suite under `test-automation/`.

## Goals

| Goal | Requirement IDs | Architectural response |
|------|-----------------|------------------------|
| G1: Invalid files never leave the browser | FR-003, FR-004, FR-011, A-002 | Validation runs in the browser on "Upload" click; no request is built until it passes |
| G2: Progress visibly updates at least once per second | FR-008, NFR-001 | XHR `upload.onprogress` drives the indicator; indicator forced to 100% on upload completion |
| G3: Everything happens on one page | NFR-002, AC-012 | One HTML document; no navigation; all messages rendered in place |
| G4: Confirmation shows name and IST time | FR-006, FR-007 | Success state shows `File.name` and a client-captured timestamp formatted for Asia/Kolkata |
| G5: Bounded retry | FR-009, FR-010 | Per-file retry budget of exactly 1 retry (Q4) |

## Proposed Solution

### Component Model

```mermaid
flowchart LR
    U[User / Browser] --> P["Upload Page<br/>dev/pdf_upload/static/index.html + styles.css"]
    P --> C["Upload Controller<br/>dev/pdf_upload/static/upload.js"]
    C -->|"validate: ext + size"| C
    C -->|"POST /upload multipart/form-data (XHR)"| S["HTTP Service (Flask)<br/>dev/pdf_upload/app.py"]
    S -->|"GET / returns page"| P
    S -.->|"no write (Q10)"| X[(No persistence)]
    T["Playwright TS suite<br/>test-automation/tests/"] -->|"HTTP + browser"| P
    T -->|"route interception for network errors"| C
```

### Components

**Component 1 — Upload Page (static assets)**
- **Location:** `dev/pdf_upload/static/` (`index.html`, `styles.css`)
- **Responsibility:** Markup and styling only. Owns the "Choose File" button, the hidden `<input type="file">` (no `multiple`, `accept=".pdf,application/pdf"` as a browser hint only), the "Upload" and "Retry" buttons, the file-name display, the progress element, and a single message region.
- **Boundary:** No logic. Does not read or validate files.

**Component 2 — Upload Controller (client script)**
- **Location:** `dev/pdf_upload/static/upload.js`
- **Responsibility:** Holds the UI state machine (see Data Flow), validates the selected `File` (extension and byte size), performs the XHR transmission, maps outcomes to user messages, and manages the per-file retry budget.
- **Boundary:** Talks to the server only through the contract `POST /upload`. Holds the selected `File` object in memory; never persists it.
- **Rendering rule:** File names are inserted with `textContent` only (never `innerHTML`).

**Component 3 — HTTP Service (Flask)**
- **Location:** `dev/pdf_upload/app.py` (application factory `create_app()`), entry point `dev/pdf_upload/__main__.py`
- **Responsibility:** Serves the upload page at `GET /` and static assets under `/static/`, and accepts `POST /upload`, reads the `file` part, and returns a JSON receipt. It performs no content, type, or size validation and writes nothing to disk (Q10).
- **Boundary:** Stateless. No database, no session, no authentication (out of scope).

**Component 4 — Verification Suite (Playwright + TypeScript)**
- **Location:** `test-automation/tests/` (specs), `test-automation/playwright.config.ts`, page object and fixtures under `test-automation/`
- **Responsibility:** Browser-level verification of every acceptance criterion in requirements.md. Generates test files in memory (PDF, non-PDF, over-limit) rather than committing large binaries.
- **Boundary:** Never imports Python code and never adds Python tooling. Base URL comes from `process.env.BASE_URL` (default `http://127.0.0.1:5000`), consistent with the environment-variable rule.

**Repo boundary summary**

| Path | Owner | Contents |
|------|-------|----------|
| `dev/` | Python | Flask service, static page assets (served by Flask), pytest tests, Python requirements |
| `test-automation/` | TypeScript | Playwright config, specs, page objects, fixtures |
| repo root | Docs | `requirements.md`, `architecture.md`, `design-review.md`, `impl-plan.md` |

Static HTML/CSS/JS lives under `dev/` because Flask serves it and it is part of the deliverable. Playwright code never lives under `dev/`.

## Data Flow

### UI State Machine

| State | Entered by | Allowed user actions | Messages |
|-------|-----------|----------------------|----------|
| Idle | Page load | Choose File; Upload (produces FR-011 error) | None |
| FileSelected | Any file chosen (replaces previous selection, FR-002) | Choose File; Upload | File name shown |
| Validation error | Upload clicked with invalid or no file | Choose File (returns to FileSelected or Idle) | "Only PDF files are allowed" (FR-003) / size message stating 50 MB (FR-004) / no-file message (FR-011) |
| Uploading | Upload passes validation | None (Choose File and Upload disabled) | Progress percentage |
| NetworkFailed (retry available) | XHR `error` event, retry budget unused | Retry (re-sends same File); Choose File | Network error message + Retry button (FR-009) |
| Failed (terminal) | Retry budget exhausted, or any non-network failure | Choose File | Generic failure message, no Retry (Q6) |
| Succeeded | HTTP 2xx received | Choose File | Success message, file name, IST timestamp (FR-006, FR-007) |

Retry budget is tracked per selected file: it starts at 0 when a file is selected and is set to 1 when Retry is clicked. A second network failure moves the state to Failed (terminal). See ADR-007 and OQ-4.

### Happy Path

```mermaid
sequenceDiagram
    actor User
    participant Page as Upload Page
    participant JS as Upload Controller
    participant Svc as Flask Service
    User->>Page: Choose File (selects report.pdf)
    Page->>JS: change event with File
    User->>Page: Upload
    JS->>JS: validate extension and size (no request yet)
    JS->>Svc: POST /upload (multipart, field "file")
    Note over JS,Svc: body streams; xhr.upload progress events fire in the browser
    JS-->>Page: percentage updates (<= 1 s apart while bytes move)
    JS->>JS: upload body fully sent, show 100%
    Svc-->>JS: 200 {"status":"received"}
    JS-->>Page: success message, file name, IST timestamp
```

### Error Path: Rejected Before Transmission

Validation failures (type, size, no file) are resolved entirely in the browser. The service receives no request, which satisfies A-002 and AC-003/AC-004/AC-013.

### Error Path: Network Failure with One Retry

```mermaid
sequenceDiagram
    participant JS as Upload Controller
    participant Svc as Flask Service
    JS->>Svc: POST /upload (attempt 1)
    Note over JS,Svc: connection lost
    JS->>JS: xhr error event, retry budget 0, show Retry
    JS->>Svc: POST /upload (attempt 2, same File, user clicked Retry)
    Note over JS,Svc: connection lost again
    JS->>JS: xhr error event, budget exhausted, state Failed (terminal)
```

### Error Path: Non-Network Failure

Any outcome other than a 2xx response or a transport `error` event (for example HTTP 400, 413, 500, or a browser-imposed timeout or abort) shows a generic failure message and enters Failed (terminal) without a Retry button. This matches Q6, which places these failure types out of scope. The client does not set its own XHR timeout (see ADR-004).

## Data Flow Notes

- Progress comes only from `xhr.upload` events. The indicator is set to 100% on the upload-complete event, which is when the request body has been fully sent. The success state then follows the 2xx response.
- The success timestamp is captured in the browser at the moment the 2xx response is received, and formatted with `Intl.DateTimeFormat` using time zone `Asia/Kolkata`, with the literal suffix "IST" (see ADR-006).
- The file name shown on success is the name from the browser's `File` object, not an echo from the server.

## Technology Stack

| Layer | Technology | Justification | ADR |
|-------|-----------|---------------|-----|
| Runtime | Python 3.11+ | Requirement of `.claude/rules/python-rules.md`; type hints | — |
| Web service | Flask 3.x (single runtime dependency) | Minimal surface for one page and one POST route | ADR-001 |
| Frontend | HTML5, CSS3, vanilla ES2020 JavaScript, no build step | Nothing to compile; served directly by Flask | ADR-002 |
| Transmission | XMLHttpRequest with `upload` progress events | Only broadly supported API that exposes upload progress | ADR-003 |
| Persistence | None | Q10: server storage not required | ADR-005 |
| Python tests | pytest (dev-only dependency) | Unit and Flask test-client tests for the service | ADR-010 |
| Browser verification | Playwright + TypeScript (existing `test-automation/`) | Required by SDLC Phase 7; already scaffolded | — |

## Architecture Decision Records (ADRs)

### ADR-001: Flask as the Python web framework

**Context:** The service needs one HTML route, one static directory, and one multipart POST route. Requirements do not name a framework.

**Decision:** Use Flask 3.x with an application factory in `dev/pdf_upload/app.py`.

**Alternatives considered:**
1. FastAPI with uvicorn and python-multipart. Adds three dependencies and an async model with no benefit for a single synchronous POST.
2. Standard library `http.server` with hand-written multipart parsing. Zero dependencies, but parsing multipart correctly (boundaries, part headers, binary bodies) is error-prone, and `cgi` is removed in Python 3.13.

**Consequences:**
- One new runtime dependency (`Flask`), which pulls in Werkzeug. Multipart parsing is delegated to Werkzeug.
- No automatic OpenAPI schema. The contract is documented in this file instead.
- Flask's built-in server is for local verification only. Production WSGI hosting is out of scope.

---

### ADR-002: Vanilla JavaScript with no framework or build step

**Context:** The page has one form, one progress element, and a small state machine.

**Decision:** Plain HTML, CSS, and ES2020 JavaScript loaded directly from `dev/pdf_upload/static/`.

**Alternatives considered:**
1. React with Vite. Adds a Node build chain under `dev/`, which conflicts with the hard rule that TS and Node tooling never mix into `dev/`.
2. Server-rendered Jinja templates with a form POST. Cannot show upload progress without a full page reload, which violates FR-008.

**Consequences:**
- No bundler, no `package.json` under `dev/`.
- State is managed by one controller object; the state table in Data Flow is the reference.
- Selectors in Playwright rely on roles and labels, not component names.

---

### ADR-003: XMLHttpRequest for transmission

**Context:** FR-008 and NFR-001 require a percentage that updates at least once per second during upload.

**Decision:** Use `XMLHttpRequest` with `xhr.upload.onprogress` and `xhr.upload.onload`.

**Alternatives considered:**
1. `fetch()` with a streamed request body. Upload progress is not exposed in a cross-browser way.
2. Chunked uploads through repeated `fetch()` calls. Adds a chunk protocol, reassembly on the server, and new contracts, none of which are in requirements.

**Consequences:**
- Callback-style code instead of `async/await` for the transfer step.
- Progress events fire from bytes handed to the network stack. A stalled connection produces no events, which is a known risk (R-02).

---

### ADR-004: No client-side or service-side transfer timeout

**Context:** The v1 design set a 120 s timeout. Requirements Q6 place timeouts out of scope, and the v2 requirements define no timeout value.

**Decision:** The controller does not set `xhr.timeout`. The service does not set a request timeout. Browser-imposed timeouts, if any occur, are treated as non-network failures (generic message, no Retry).

**Alternatives considered:**
1. Keep a 120 s client timeout. Introduces a behavior the requirements did not ask for and would need its own message and retry rule.
2. Add a server-side idle timeout. Also unspecified by requirements and adds configuration with no acceptance criterion behind it.

**Consequences:**
- A hung connection may stay in the Uploading state until the browser gives up. This is accepted under Q6 and recorded as R-03.

---

### ADR-005: No server-side persistence

**Context:** Q10 states that server-side validation, storage, and acceptance criteria are not required for this story. The story's "SO THAT" clause names a downstream pipeline that is out of scope.

**Decision:** The service reads the `file` part and discards it at the end of the request. It writes nothing to disk and never uses the client-supplied file name as a path.

**Alternatives considered:**
1. Write to `dev/uploads/<generated-name>.pdf`. Would satisfy a future pipeline but is storage that Q10 excludes, and it would require a retention policy that is not specified.
2. Write to a system temp directory and delete immediately. Same I/O cost as option 1 with no benefit, since nothing reads the file.

**Consequences:**
- Uploaded content is not available to any later process. The downstream pipeline story must add storage, validation, and idempotency (R-05).
- No path-traversal surface exists in this story, because the file name is never used as a path.

---

### ADR-006: Upload timestamp captured in the browser, displayed in IST

**Context:** FR-007 requires the upload timestamp in India Standard Time (UTC+05:30). The requirement does not say whose clock is authoritative.

**Decision:** The controller records `new Date()` when the 2xx response arrives, and formats it with `Intl.DateTimeFormat` using `timeZone: 'Asia/Kolkata'`, appending the literal suffix "IST". The service returns no timestamp.

**Alternatives considered:**
1. Service clock: the response includes an ISO 8601 time with `+05:30`. Authoritative for the server's receipt time, but it makes the success state depend on parsing a response body and adds a failure branch for malformed JSON.
2. Store UTC and render in the viewer's local zone. Rejected because the requirement is explicitly IST, and a user outside India would see a non-IST time.

**Consequences:**
- A user whose computer clock is wrong sees a wrong time. Accepted, since the requirement is a display of completion time, not an audit record (R-06).
- `Intl` with a named time zone is required. All evergreen browsers support it.

---

### ADR-007: Retry budget of one per selected file, re-sending the same `File`

**Context:** FR-009 and FR-010 require a Retry button after a network error that re-sends the same file. Q4 limits retries to one.

**Decision:** The controller keeps the selected `File` in memory and a per-file retry counter. Selecting a new file resets the counter to 0. Clicking Retry sets it to 1 and re-sends the same `File`. A second network failure enters the terminal Failed state with no Retry button.

**Alternatives considered:**
1. Automatic retry with backoff. Not what AC-009/AC-010 describe, which is a user-visible button.
2. Unlimited manual retries. Contradicts Q4.
3. Re-read the file from the input element. Unnecessary, because the `File` object remains valid in memory, and a re-read could pick up a changed file.

**Consequences:**
- "Maximum 1 retry attempt" is read as at most 2 transmissions in total (initial plus one retry). See OQ-4.
- Upload is disabled after a failure until a new file is selected, so Retry is the only way to resend the same file.

---

### ADR-008: Validation limited to extension and byte size, in the browser

**Context:** Q2 resolves type validation by file extension. Q1 sets the limit at 50 MB, where MB is 1,048,576 bytes, so the limit is 52,428,800 bytes, inclusive.

**Decision:**
- Type: the final dot-separated suffix of `File.name`, compared case-insensitively to `.pdf`. Checked only on "Upload" click.
- Size: `File.size <= 52,428,800` passes. Checked only on "Upload" click.
- No MIME sniffing (`File.type` is not checked) and no magic-byte inspection.
- The service performs no content, type, or size validation. The only server-side limit is the transport ceiling in ADR-009.

**Alternatives considered:**
1. Check `File.type === 'application/pdf'`. Browsers derive this from the extension, so it adds nothing for the stated rule and can differ across operating systems.
2. Check the `%PDF-` header bytes. Stronger, but it contradicts the resolved Q2 and would reject files the requirements accept.
3. Server-side validation mirroring the client. Excluded by Q10.

**Consequences:**
- A non-PDF renamed to `.pdf` is accepted and transmitted (Q2, known edge case).
- The 50 MB constant exists in both `upload.js` and `dev/pdf_upload/config.py`. A test pins the boundary (R-07).

---

### ADR-009: Transport-level request ceiling

**Context:** Without a ceiling, a single request can consume unbounded memory or disk before Werkzeug finishes parsing. Q10 excludes server-side validation, but a resource guard is not content validation. Its value must sit above 52,428,800 bytes plus multipart envelope overhead, or a valid 50 MB file would be rejected.

**Decision:** Set `MAX_CONTENT_LENGTH` to 52,428,800 + 1,048,576 bytes (50 MiB file plus a fixed 1 MiB allowance for multipart headers). Requests above it receive 413 with `{"error":"request_too_large"}`.

**Alternatives considered:**
1. No ceiling. Leaves an unbounded-memory exposure with no benefit.
2. Ceiling of exactly 52,428,800 bytes. Rejects valid boundary-size files because the multipart envelope adds bytes.

**Consequences:**
- The service enforces a size bound that the requirement assigns to the browser. This needs confirmation (OQ-1).

---

### ADR-010: pytest as the dev-only Python test runner

**Context:** The skill requires unit and integration targets for Python. The existing `dev/requirements.txt` pins `pytest==7.4.3` and `pytest-cov`, `flask-cors` among others.

**Decision:** Keep pytest as the only test runner for `dev/`, with the Flask test client for route tests. Remove `flask-cors` (no cross-origin use; see Migration). Drop `pytest-cov` from the default run, since coverage is not a requirement.

**Alternatives considered:**
1. `unittest` from the standard library. Zero additional dependency. Acceptable, but it gives no fixture model for the Flask test client.
2. No Python tests; rely on Playwright only. Leaves the service's request ceiling and no-persistence behavior untested at the unit level.

**Consequences:**
- One dev-only dependency (`pytest`), declared in `dev/requirements-dev.txt`, separate from runtime `dev/requirements.txt`.

## Contracts

### HTTP Contract (service)

| Method | Path | Request | Success | Failure |
|--------|------|---------|---------|---------|
| GET | `/` | none | 200, `text/html`, the upload page | none defined |
| GET | `/static/<asset>` | none | 200, asset bytes | 404 for unknown assets |
| POST | `/upload` | `multipart/form-data`, one part named `file` containing the PDF bytes | 200, `{"status":"received"}` | 400 `{"error":"no_file"}` when the `file` part is absent; 413 `{"error":"request_too_large"}`; 500 `{"error":"internal_error"}` |

Rules that apply to every response:
- The response body is JSON with a single `error` or `status` key, and no other fields.
- Error codes are machine-readable and are never shown to the user. The browser maps all non-2xx outcomes to fixed copy.
- The service never echoes the client file name in a response, and never returns stack traces.
- The service does not set cookies and does not enable CORS. Same-origin use is the only supported mode.

### Browser Contract (controller)

| Element or event | Source | Consumer behavior |
|----------------|--------|-------------------|
| Hidden `<input type="file">` `change` | Browser | Replace selection; reset retry counter; clear messages |
| "Choose File" button | Page | Calls `click()` on the hidden input; disabled while Uploading |
| "Upload" button click | Page | Validate; if valid, start XHR; disabled while Uploading and after failure |
| `xhr.upload` `progress` event | XHR | Update percentage from `loaded / total` when `lengthComputable` is true |
| `xhr.upload` `load` event | XHR | Set percentage to 100 |
| `xhr` `load` with status 2xx | XHR | Success state; capture timestamp |
| `xhr` `error` event | XHR | Network error path (retry budget check) |
| `xhr` `timeout`, `abort`, or any other status | XHR | Generic failure path, terminal |

### Message Catalogue

| Condition | Message (exact text where required) | Source |
|-----------|-------------------------------------|--------|
| Non-PDF extension | `Only PDF files are allowed` | AC-003, required verbatim |
| Size > 52,428,800 bytes | `File is larger than the 50 MB limit` | AC-004 (must state 50 MB) |
| No file on Upload | `Please choose a PDF file before uploading` | AC-013 |
| Network error | `Upload failed due to a network error.` | AC-009 |
| Generic failure | `Upload failed. Please select the file and try again.` | Q6 |
| Success | `Upload successful` plus file name and `… IST` timestamp | AC-006, AC-007 |

Wording other than the first entry is at the implementer's discretion (Q3).

## Security Considerations

1. **Input handling:** The file's name and bytes are untrusted. The name is rendered only with `textContent`. The bytes are read and discarded (ADR-005).
2. **Path safety:** The service never builds a filesystem path from client input, so there is no traversal surface in this story.
3. **Resource exhaustion:** The transport ceiling (ADR-009) bounds per-request body size.
4. **Process exposure:** The service binds to `127.0.0.1` by default, runs with Flask debug mode disabled, and must not expose the Werkzeug debugger.
5. **No secrets:** The feature needs no credentials, tokens, or environment-held secrets. Playwright's base URL is read from `process.env.BASE_URL`, and no value is committed.
6. **CSRF and abuse:** No authentication or session exists (out of scope). A cross-site form POST could reach the local service. Impact is limited because nothing is persisted and the endpoint returns no data. Accepted, recorded as R-08.
7. **Out of scope:** Malware scanning, authentication, authorization, and rate limiting.

## Quality Attributes

| Attribute | Target | How it is met |
|-----------|--------|---------------|
| Progress responsiveness | Percentage changes at intervals ≤ 1 s while bytes are moving (NFR-001) | Native `xhr.upload` events; no client-side throttling that could delay past 1 s |
| Single-page flow | No navigation (NFR-002) | One document; XHR instead of form submit |
| Simplicity | No build step, one runtime dependency | ADR-001, ADR-002 |
| Maintainability | Each module has one responsibility | Three frontend files and one Python module, see Component Model |

## Testing Strategy

### Python unit and route tests (pytest, `dev/tests/`)
- `GET /` returns 200 and the page contains the upload control.
- `POST /upload` with a `file` part returns 200 `{"status":"received"}`.
- `POST /upload` without a `file` part returns 400 `{"error":"no_file"}`.
- `POST /upload` above the transport ceiling returns 413.
- A request with a file part leaves no file on disk (scan of the working directory before and after).
- The configured ceiling equals 52,428,800 + 1,048,576.
- The application is not started with debug mode enabled.

### Browser verification targets (Playwright + TypeScript, `test-automation/tests/`)
- File selection (FR-001, FR-002, AC-001, AC-002): one file accepted; second selection replaces the first.
- Validation (FR-003, FR-004, FR-011, AC-003, AC-004, AC-013): non-PDF, oversize, and empty submit each show the right message and produce no request, asserted by a route spy on `/upload`.
- Boundary (FR-004, Q1): a file of exactly 52,428,800 bytes is accepted and sent; 52,428,801 bytes is rejected. Sizes are generated in memory.
- Transmission and success (FR-005, FR-006, FR-007, AC-005, AC-006, AC-007): success message, file name, and an IST timestamp matching `Asia/Kolkata` formatting.
- Progress (FR-008, NFR-001, AC-008, AC-011): percentage visible, reaches 100%, and updates no more than 1 s apart under throttled upload (Chromium CDP network throttling, or a delayed route).
- Network retry (FR-009, FR-010, AC-009, AC-010): `route.abort()` produces the network error and Retry; Retry re-sends the same file without re-selection; a second abort leaves no Retry.
- Single page (NFR-002, AC-012): all controls and messages remain on `/`.
- Traceability check: every AC ID in requirements.md appears in at least one spec name or test annotation.

Playwright config uses `baseURL: process.env.BASE_URL || 'http://127.0.0.1:5000'`. The `webServer` entry starts the Python service from `dev/` as an external command. No Python config is placed under `test-automation/`.

## Risks and Mitigations

| ID | Risk | Impact | Likelihood | Mitigation |
|----|------|--------|-----------|------------|
| R-01 | Browser `File.name` contains HTML; rendered unsafely | High | Medium | `textContent` only; Playwright test with a name containing `<img>` markup |
| R-02 | Stalled upload produces no progress events, so the 1 s bound is missed | Medium | Medium | Accepted as inherent to the browser; test measures throttled, not stalled, transfer; flagged to design review |
| R-03 | No timeout, so a hung request stays in Uploading | Medium | Low | Accepted under Q6 (ADR-004); the user can reload |
| R-04 | Zero-byte file passes size check and is transmitted | Low | High | Accepted pending OQ-3 |
| R-05 | Retry after a lost response may duplicate a file in a later pipeline | Medium (future) | Low | No persistence now (ADR-005). Downstream story must add idempotency keys |
| R-06 | Client clock is wrong, so timestamp is wrong | Low | Medium | ADR-006 alternative (server time) recorded; accepted for display |
| R-07 | 50 MB constant duplicated in JS and Python, which can drift | Medium | Low | Boundary test pins both; single source is `dev/pdf_upload/config.py` documented as authoritative |
| R-08 | Cross-site POST to the local service | Low | Low | Binds to `127.0.0.1`; no persistence; no response data (see Security item 6) |
| R-09 | Renamed non-PDF accepted | Low | High | Accepted per Q2 |

## Open Questions

- **OQ-1 (transport ceiling):** Is the request ceiling in ADR-009 consistent with Q10, given it enforces size on the server? Default: included as a resource guard, not validation. Confirm.
- **OQ-2 (persistence):** Should a later story persist uploads for the pipeline? Default for this story: no persistence (Q10). Confirm.
- **OQ-3 (zero-byte PDF):** Should a zero-byte file be rejected in the browser? Default: transmitted and reported as success. Confirm.
- **OQ-4 (retry count):** Does "maximum of 1 retry attempt" allow exactly 2 total transmissions? Default: yes (ADR-007). Confirm.
- **OQ-5 (terminal failure):** After a terminal failure, must the user re-select the file to upload again? Default: yes (state table). Confirm.
- **OQ-6 (endpoint and port):** Accept `POST /upload` and `127.0.0.1:5000` as defaults? These are design choices, not requirements.

## Deployment (Local Verification)

```
dev/
└── pdf_upload/
    ├── __main__.py        # starts Flask on 127.0.0.1:5000, debug off
    ├── app.py             # create_app(): GET /, POST /upload, static route
    ├── config.py          # MAX_FILE_BYTES, MAX_REQUEST_BYTES, bind address
    └── static/
        ├── index.html
        ├── styles.css
        └── upload.js
```

- Start: run the package entry point from `dev/` with the Python environment that has `dev/requirements.txt` installed.
- Browse to `http://127.0.0.1:5000/`.
- Production hosting (WSGI server, reverse proxy, TLS, disk monitoring) is out of scope.

## Migration and Blast Radius

This story replaces a v1 implementation that already exists in the repository. Nothing below is deleted by this document. Each deletion requires explicit user confirmation (CLAUDE.md, Bash and deletion rules), and the impl-plan must carry each one as a confirmation step.

| Existing artifact | v1 behavior that conflicts with v2 | Disposition |
|-------------------|------------------------------------|-------------|
| `dev/app.py` | `/upload` writes to disk, uses CORS, 120 s timeout, MIME check | Replaced by `dev/pdf_upload/app.py` |
| `dev/config.py` | Upload folder, timeout | Replaced by `dev/pdf_upload/config.py` |
| `dev/validators.py`, `dev/storage.py` | MIME validation, filesystem storage | Delete (after confirmation); logic not reused |
| `dev/test_validators.py`, `dev/test_storage.py` | Test the removed modules | Delete (after confirmation); replaced by the Testing Strategy |
| `dev/static/*` | Old UI with progress throttling and 120 s timeout | Moved to `dev/pdf_upload/static/` and rewritten; old copies deleted after confirmation |
| `dev/requirements.txt` | Pins `flask-cors` and `pytest-cov` | Rewritten: runtime `Flask` only; `pytest` moves to `dev/requirements-dev.txt` |
| `dev/upload/` (runtime folder) | Created by v1 storage | Delete after confirmation; no longer created |
| `dev/README.md`, `dev/TESTING.md`, `dev/RUN_NOTES.md` | Describe v1 behavior and claim completion | Refresh for v2 or delete after confirmation. `RUN_NOTES.md` must not be read as current status |
| `test-automation/tests/*.spec.ts` (8 files) | Encode v1 criteria (MIME, backend API, WCAG, storage) | Replaced by the specs in the Testing Strategy; old specs deleted after confirmation |
| `test-automation/playwright.config.ts` | Default base URL `http://localhost:5000` | Change default to `http://127.0.0.1:5000` so it matches the bind address (IPv6 `localhost` resolution would otherwise miss the IPv4-only listener) |
| `test-automation/fixtures/fake.pdf` | Reusable sample | Keep; in-memory generation is used for size and boundary cases |
| `test-automation/VERIFICATION_REPORT.md`, `test-results/` | Output of v1 verification | Stale artifacts; not regenerated by this design |

Backward compatibility: no external consumer of the v1 `/upload` contract is identified in requirements.md (Backward Compatibility section), so no compatibility shim is designed.

## Requirements Traceability

| Requirement / AC | Architectural element | Verification |
|------------------|-----------------------|--------------|
| FR-001 / AC-001 | Upload Page (Choose File button, hidden file input) | Playwright file-selection spec |
| FR-002 / AC-002 | Controller `change` handler (replace selection) | Playwright: second selection replaces first |
| FR-003 / AC-003 | Controller validation (ADR-008), message catalogue | Playwright: non-PDF, route spy shows no request |
| FR-004 / AC-004 | Controller validation, 52,428,800-byte inclusive limit | Playwright: boundary pair (exact and +1 byte) |
| FR-005 / AC-005 | Controller XHR `POST /upload` (contract) | Playwright: request observed with field `file` |
| FR-006 / AC-006 | Succeeded state, 2xx handling | Playwright: success message |
| FR-007 / AC-007 | Timestamp capture and IST formatting (ADR-006) | Playwright: `Asia/Kolkata` formatted time matches |
| FR-008 / AC-008 | `xhr.upload` progress rendering | Playwright: percentage visible |
| FR-009 / AC-009 | NetworkFailed state, Retry button (ADR-007) | Playwright: `route.abort()` shows Retry |
| FR-010 / AC-010 | Retry re-sends the held `File` | Playwright: same file name in second request, no re-selection |
| FR-011 / AC-013 | Validation branch for empty selection | Playwright: no request sent, message shown |
| NFR-001 / AC-011 | Native progress events; 100% on upload load | Playwright under throttling: gaps ≤ 1 s, reaches 100% |
| NFR-002 / AC-012 | Single document, XHR instead of navigation | Playwright: no URL change; controls on `/` |

Story-level traceability: "intuitive interface" is covered by NFR-002 only, as stated in requirements.md. No other UX target is architected.

## Risks Summary

The full risk register is in the Risks and Mitigations section above (R-01 to R-09). Highest-impact items for design review: R-01 (unsafe rendering of file name), R-02 (progress gaps on stalled connections, a known limit of the browser API), and R-05 (duplication risk for the future pipeline).

---

**Document Status:** DRAFT v2.0 — pending design review  
**Next Phase:** Design Review (design-review.md), which must address OQ-1 through OQ-6  
**Implementation Phase:** Phase 5, after impl-plan.md
