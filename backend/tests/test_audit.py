import pytest
from fastapi.testclient import TestClient

def get_admin_token(client: TestClient) -> dict[str, str]:
    response = client.post("/api/v1/auth/login", json={"email": "admin@example.com", "password": "Admin123!"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def get_analyst_token(client: TestClient) -> dict[str, str]:
    response = client.post("/api/v1/auth/login", json={"email": "analyst@example.com", "password": "Analyst123!"})
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}

def test_audit_logs_unauthorized(client: TestClient):
    analyst_token = get_analyst_token(client)
    response = client.get("/api/v1/audit-logs", headers=analyst_token)
    assert response.status_code == 403

def test_audit_logs_authorized(client: TestClient):
    admin_token = get_admin_token(client)
    response = client.get("/api/v1/audit-logs", headers=admin_token)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "total" in data

def test_chain_of_custody_case(client: TestClient):
    admin_token = get_admin_token(client)
    # Create a case first to generate a CoC event
    case_data = {
        "title": "Audit Test Case",
        "description": "Testing audit log creation"
    }
    response = client.post("/api/v1/cases", headers=admin_token, json=case_data)
    assert response.status_code == 201
    case_id = response.json()["id"]

    # Retrieve CoC for the case
    coc_response = client.get(f"/api/v1/chain-of-custody/case/{case_id}", headers=admin_token)
    assert coc_response.status_code == 200
    coc_events = coc_response.json()
    assert len(coc_events) > 0
    assert coc_events[-1]["action"] == "Case Created"

    # Also test audit logs to ensure this POST request was logged
    audit_response = client.get("/api/v1/audit-logs", headers=admin_token)
    assert audit_response.status_code == 200
    audit_logs = audit_response.json()["items"]
    
    # Verify the POST request to /api/v1/cases was logged
    found = False
    for log in audit_logs:
        if log["endpoint"].endswith("/api/v1/cases") and log["http_method"] == "POST":
            found = True
            break
    assert found
