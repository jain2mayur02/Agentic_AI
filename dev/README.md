# PDF Document Upload System

Single-page PDF upload interface for EPMCDMETST-77260.

## Setup

```powershell
cd dev
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`.

## Behavior

- Select exactly one file. A later selection replaces the previous selection.
- The browser accepts only a case-insensitive `.pdf` extension and `application/pdf` MIME type.
- Files are accepted only when their size is no greater than 50 MB.
- Upload uses `POST /upload` multipart field `file`.
- Progress uses XMLHttpRequest upload events.
- Success shows the filename and timestamp in Asia/Kolkata (IST).
- Network errors show a Retry control and preserve the selected file for repeated retry attempts.
- Successful upload clears the selection.

## Tests

```powershell
cd dev
python -m pytest -q
```

Current result: 25 passed, 0 failed.

## Boundaries

- Uploaded files are not persisted.
- The service has no application transfer timeout.
- CORS is not enabled.
- Python implementation and tests stay under `dev/`.
- Playwright verification stays under `test-automation/`.
