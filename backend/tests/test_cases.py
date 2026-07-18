import pytest
from fastapi.testclient import TestClient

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

def test_create_case(client: TestClient, admin_headers: dict[str, str]) -> None:
    data = {
        "title": "Test Case 1",
        "description": "A test case",
        "status": "Open",
        "priority": "High"
    }
    response = client.post("/api/v1/cases", json=data, headers=admin_headers)
    assert response.status_code == 201
    created_case = response.json()
    assert created_case["title"] == data["title"]
    assert created_case["case_number"].startswith("CAS-")
    assert created_case["created_by"] == "00000000-0000-0000-0000-000000000001"
    assert created_case["assigned_to"] is None

def test_analyst_cannot_see_unassigned_case(client: TestClient, admin_headers: dict[str, str], analyst_headers: dict[str, str]) -> None:
    # Admin creates a case unassigned
    data = {
        "title": "Admin Only Case",
        "description": "Test",
    }
    res = client.post("/api/v1/cases", json=data, headers=admin_headers)
    assert res.status_code == 201
    
    # Analyst tries to view cases
    res2 = client.get("/api/v1/cases", headers=analyst_headers)
    assert res2.status_code == 200
    assert len(res2.json()) == 0

def test_analyst_can_see_assigned_case(client: TestClient, admin_headers: dict[str, str], analyst_headers: dict[str, str]) -> None:
    # Admin creates a case assigned to analyst
    data = {
        "title": "Analyst Case",
        "description": "Test",
        "assigned_to": "00000000-0000-0000-0000-000000000002"
    }
    res = client.post("/api/v1/cases", json=data, headers=admin_headers)
    assert res.status_code == 201
    
    # Analyst tries to view cases
    res2 = client.get("/api/v1/cases", headers=analyst_headers)
    assert res2.status_code == 200
    assert len(res2.json()) == 1
    assert res2.json()[0]["title"] == "Analyst Case"

def test_soft_delete_case(client: TestClient, admin_headers: dict[str, str]) -> None:
    data = {
        "title": "To be deleted",
        "description": "Test",
    }
    res = client.post("/api/v1/cases", json=data, headers=admin_headers)
    case_id = res.json()["id"]
    
    # Delete it
    del_res = client.delete(f"/api/v1/cases/{case_id}", headers=admin_headers)
    assert del_res.status_code == 200
    
    # Try to fetch it
    get_res = client.get(f"/api/v1/cases/{case_id}", headers=admin_headers)
    assert get_res.status_code == 404

def test_case_search_and_filter(client: TestClient, admin_headers: dict[str, str]) -> None:
    # Create two cases
    client.post("/api/v1/cases", json={"title": "Forensic Alpha", "description": "...", "status": "In Progress", "priority": "Critical"}, headers=admin_headers)
    client.post("/api/v1/cases", json={"title": "Beta Investigation", "description": "...", "status": "Open", "priority": "Low"}, headers=admin_headers)
    
    # Search
    res = client.get("/api/v1/cases?search=Alpha", headers=admin_headers)
    assert len(res.json()) == 1
    assert res.json()[0]["title"] == "Forensic Alpha"
    
    # Filter status
    res = client.get("/api/v1/cases?status=Open", headers=admin_headers)
    assert len(res.json()) == 1
    assert res.json()[0]["title"] == "Beta Investigation"
    
    # Filter priority
    res = client.get("/api/v1/cases?priority=Critical", headers=admin_headers)
    assert len(res.json()) == 1
    assert res.json()[0]["priority"] == "Critical"


def test_archive_case(client: TestClient, admin_token: str):
    # Create case
    case_resp = client.post(
        "/api/v1/cases",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"title": "Test Archive", "description": "Desc"}
    )
    case_id = case_resp.json()["id"]

    # Archive
    resp = client.post(
        f"/api/v1/cases/{case_id}/archive",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "Archived"

def test_restore_case(client: TestClient, admin_token: str):
    # Create case
    case_resp = client.post(
        "/api/v1/cases",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"title": "Test Restore", "description": "Desc", "status": "Archived"}
    )
    case_id = case_resp.json()["id"]

    # Restore
    resp = client.post(
        f"/api/v1/cases/{case_id}/restore",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert resp.status_code == 200
    assert resp.json()["status"] == "Open"

def test_duplicate_case(client: TestClient, admin_token: str):
    case_resp = client.post(
        "/api/v1/cases",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"title": "Test Duplicate", "description": "Desc"}
    )
    case_id = case_resp.json()["id"]

    # Duplicate
    resp = client.post(
        f"/api/v1/cases/{case_id}/duplicate",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["title"] == "Test Duplicate - Copy"
    assert data["id"] != case_id

def test_export_case(client: TestClient, admin_token: str):
    case_resp = client.post(
        "/api/v1/cases",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"title": "Test Export", "description": "Desc"}
    )
    case_id = case_resp.json()["id"]

    # Export
    resp = client.get(
        f"/api/v1/cases/{case_id}/export",
        headers={"Authorization": f"Bearer {admin_token}"}
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "case" in data
    assert "evidence" in data
    assert "analysis" in data
    assert data["case"]["id"] == case_id
