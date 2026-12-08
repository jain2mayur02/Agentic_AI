from io import BytesIO

import pytest

from app import app


@pytest.fixture
def client():
    app.config.update(TESTING=True)
    return app.test_client()


def test_upload_page_is_served(client):
    response = client.get("/")
    assert response.status_code == 200
    assert b"Choose File" in response.data


def test_upload_accepts_multipart_file(client):
    response = client.post(
        "/upload",
        data={"file": (BytesIO(b"%PDF-1.7"), "document.pdf")},
        content_type="multipart/form-data",
    )
    assert response.status_code == 200
    assert response.get_json() == {"status": "received"}


def test_upload_rejects_missing_file(client):
    response = client.post("/upload", data={}, content_type="multipart/form-data")
    assert response.status_code == 400
    assert response.get_json() == {"error": "No file selected"}
