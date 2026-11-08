import pytest
from fastapi.testclient import TestClient

def test_agent_chat_endpoint(client: TestClient):
    # Log in as admin
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.com", "password": "Admin123!"}
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Create case
    case_res = client.post(
        "/api/v1/cases",
        json={"title": "Agent Test Case", "description": "Agent unit test", "status": "Open", "priority": "High"},
        headers=headers
    )
    assert case_res.status_code == 201
    case_id = case_res.json()["id"]

    # Upload evidence
    png_bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\nIDATx\x9cc\x00\x01\x00\x00\x05\x00\x01\r\n-\xb4\x00\x00\x00\x00IEND\xaeB`\x82"
    ev_res = client.post(
        f"/api/v1/cases/{case_id}/evidence",
        files={"file": ("agent_sample.png", png_bytes, "image/png")},
        headers=headers
    )
    assert ev_res.status_code == 201
    evidence_id = ev_res.json()["id"]

    # Chat with agent
    chat_res = client.post(
        f"/api/v1/cases/{case_id}/evidence/{evidence_id}/agent/chat",
        json={"message": "Draft a courtroom sworn affidavit for this exhibit.", "history": []},
        headers=headers
    )
    assert chat_res.status_code == 200
    data = chat_res.json()
    assert "response" in data
    assert "Sworn Statement" in data["response"] or "Forensic" in data["response"]
    assert "engine" in data

    # Audit with agent
    audit_res = client.get(
        f"/api/v1/cases/{case_id}/evidence/{evidence_id}/agent/audit",
        headers=headers
    )
    assert audit_res.status_code == 200
    audit_data = audit_res.json()
    assert "semantic_checklist" in audit_data
    assert len(audit_data["semantic_checklist"]) >= 4
