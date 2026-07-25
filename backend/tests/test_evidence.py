import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock

def login(client: TestClient, email: str, password: str):
    return client.post("/api/v1/auth/login", json={"email": email, "password": password})

def get_token(client: TestClient, email: str, password: str) -> str:
    response = login(client, email, password)
    return response.json()["access_token"]

@pytest.fixture
def admin_token(client: TestClient) -> str:
    return get_token(client, "admin@example.com", "Admin123!")

@pytest.fixture
def analyst_token(client: TestClient) -> str:
    return get_token(client, "analyst@example.com", "Analyst123!")

@pytest.fixture
def admin_headers(admin_token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {admin_token}"}

@pytest.fixture
def analyst_headers(analyst_token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {analyst_token}"}

@pytest.fixture
def sample_case_id(client: TestClient, admin_headers: dict[str, str]) -> str:
    res = client.post("/api/v1/cases", json={"title": "Test Case", "description": "Desc"}, headers=admin_headers)
    return res.json()["id"]

@pytest.fixture
def assigned_case_id(client: TestClient, admin_headers: dict[str, str]) -> str:
    # Assign to the analyst (id ending in ...002)
    res = client.post(
        "/api/v1/cases", 
        json={"title": "Analyst Case", "description": "Desc", "assigned_to": "00000000-0000-0000-0000-000000000002"}, 
        headers=admin_headers
    )
    return res.json()["id"]


def test_upload_evidence_success_and_hash(client: TestClient, admin_headers: dict[str, str], sample_case_id: str, monkeypatch) -> None:
    import app.api.v1.evidence as evidence_module
    monkeypatch.setattr(evidence_module.storage_service, "upload_file", AsyncMock(side_effect=lambda path, *_: path))
    # Upload a small text file
    file_content = b"test content " + __import__("uuid").uuid4().bytes
    files = {"file": ("evidence.txt", file_content, "text/plain")}
    
    res = client.post(f"/api/v1/cases/{sample_case_id}/evidence", files=files, headers=admin_headers)
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["filename"] == "evidence.txt"
    assert data["file_size"] == len(file_content)
    
    import hashlib
    expected_hash = hashlib.sha256(file_content).hexdigest()
    assert data["file_hash"] == expected_hash


def test_upload_evidence_recovers_image_mime_type(client: TestClient, admin_headers: dict[str, str], sample_case_id: str, monkeypatch) -> None:
    import app.api.v1.evidence as evidence_module

    monkeypatch.setattr(evidence_module.storage_service, "upload_file", AsyncMock(side_effect=lambda path, *_: path))
    response = client.post(
        f"/api/v1/cases/{sample_case_id}/evidence",
        files={"file": ("camera-image.jpg", b"image bytes", "application/octet-stream")},
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["mime_type"] == "image/jpeg"

def test_upload_evidence_invalid_extension(client: TestClient, admin_headers: dict[str, str], sample_case_id: str) -> None:
    files = {"file": ("malware.exe", b"bad stuff", "application/x-msdownload")}
    res = client.post(f"/api/v1/cases/{sample_case_id}/evidence", files=files, headers=admin_headers)
    assert res.status_code == 400
    assert "File type not allowed" in res.json()["detail"]

def test_upload_evidence_size_limit(client: TestClient, admin_headers: dict[str, str], sample_case_id: str) -> None:
    # Mocking MAX_FILE_SIZE logic (FastAPI reads into memory/spool for File(...), we can simulate a large file)
    # Instead of uploading 100MB in test, we can just patch MAX_FILE_SIZE
    import app.api.v1.evidence as evidence_module
    old_limit = evidence_module.MAX_FILE_SIZE
    try:
        evidence_module.MAX_FILE_SIZE = 10 # 10 bytes limit
        files = {"file": ("large.txt", b"this is more than 10 bytes", "text/plain")}
        res = client.post(f"/api/v1/cases/{sample_case_id}/evidence", files=files, headers=admin_headers)
        assert res.status_code == 400
        assert "exceeds" in res.json()["detail"]
    finally:
        evidence_module.MAX_FILE_SIZE = old_limit

def test_rbac_analyst_cannot_access_unassigned_evidence(client: TestClient, analyst_headers: dict[str, str], sample_case_id: str) -> None:
    # `sample_case_id` is NOT assigned to analyst
    files = {"file": ("evidence.txt", b"test " + __import__("uuid").uuid4().bytes, "text/plain")}
    res = client.post(f"/api/v1/cases/{sample_case_id}/evidence", files=files, headers=analyst_headers)
    assert res.status_code == 403

def test_rbac_analyst_can_access_assigned_evidence(client: TestClient, analyst_headers: dict[str, str], assigned_case_id: str, monkeypatch) -> None:
    import app.api.v1.evidence as evidence_module
    monkeypatch.setattr(evidence_module.storage_service, "upload_file", AsyncMock(side_effect=lambda path, *_: path))
    # Upload
    files = {"file": ("evidence.txt", b"test " + __import__("uuid").uuid4().bytes, "text/plain")}
    res = client.post(f"/api/v1/cases/{assigned_case_id}/evidence", files=files, headers=analyst_headers)
    assert res.status_code == 201, res.text
    
    # List
    list_res = client.get(f"/api/v1/cases/{assigned_case_id}/evidence", headers=analyst_headers)
    assert list_res.status_code == 200
    assert len(list_res.json()["evidence"]) == 1

def test_delete_evidence(client: TestClient, admin_headers: dict[str, str], sample_case_id: str, monkeypatch) -> None:
    import app.api.v1.evidence as evidence_module
    monkeypatch.setattr(evidence_module.storage_service, "upload_file", AsyncMock(side_effect=lambda path, *_: path))
    monkeypatch.setattr(evidence_module.storage_service, "delete_file", AsyncMock(return_value=True))
    # Create
    files = {"file": ("delete_me.txt", b"test " + __import__("uuid").uuid4().bytes, "text/plain")}
    res = client.post(f"/api/v1/cases/{sample_case_id}/evidence", files=files, headers=admin_headers)
    ev_id = res.json()["id"]
    
    # Delete
    del_res = client.delete(f"/api/v1/evidence/{ev_id}", headers=admin_headers)
    assert del_res.status_code == 200
    
    # Get -> 404
    get_res = client.get(f"/api/v1/evidence/{ev_id}", headers=admin_headers)
    assert get_res.status_code == 404


def test_evidence_url_returns_storage_signed_url(client: TestClient, admin_headers: dict[str, str], sample_case_id: str, monkeypatch) -> None:
    import app.api.v1.evidence as evidence_module

    signed_url = "https://example.supabase.co/storage/v1/object/sign/forensics/evidence.jpg?token=test"
    monkeypatch.setattr(evidence_module.storage_service, "get_signed_url", AsyncMock(return_value=signed_url))
    monkeypatch.setattr(evidence_module.storage_service, "upload_file", AsyncMock(side_effect=lambda path, *_: path))
    upload = client.post(
        f"/api/v1/cases/{sample_case_id}/evidence",
        files={"file": ("evidence.jpg", b"preview bytes", "image/jpeg")},
        headers=admin_headers,
    )

    response = client.get(f"/api/v1/evidence/{upload.json()['id']}/url", headers=admin_headers)

    assert response.status_code == 200
    assert response.json() == {"url": signed_url}


