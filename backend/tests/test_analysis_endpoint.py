import pytest
from unittest.mock import patch, MagicMock

def test_trigger_analysis_endpoint(client, db_session, test_user):
    from app.models.case import Case
    from app.models.evidence import EvidenceFile
    
    # Create test case and evidence
    case = Case(case_number="CASE-API-001", title="Test Case", description="Test", created_by=test_user.id, assigned_to=test_user.id)
    db_session.add(case)
    db_session.commit()
    db_session.refresh(case)

    evidence = EvidenceFile(
        case_id=case.id,
        filename="test.jpg",
        original_filename="test.jpg",
        mime_type="image/jpeg",
        file_size=1024,
        file_hash="fakehash",
        storage_path="path/to/test.jpg",
        uploaded_by=test_user.id
    )
    db_session.add(evidence)
    db_session.commit()
    db_session.refresh(evidence)

    # Need an auth token
    from app.services.auth import create_access_token
    token = create_access_token(test_user)
    headers = {"Authorization": f"Bearer {token}"}

    with patch('app.api.v1.endpoints.analysis.analysis_service') as mock_service:
        mock_service.SUPPORTED_MIME_TYPES = ["image/jpeg"]
        
        response = client.post(
            f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=EXIF",
            headers=headers
        )
        
    assert response.status_code == 200
    data = response.json()
    assert data["analysis_type"] == "EXIF"
    assert data["status"] == "PENDING"
    assert data["evidence_id"] == str(evidence.id)

def test_trigger_analysis_unsupported_mime(client, db_session, test_user):
    from app.models.case import Case
    from app.models.evidence import EvidenceFile
    
    # Create test case and evidence
    case = Case(case_number="CASE-API-002", title="Test Case", description="Test", created_by=test_user.id, assigned_to=test_user.id)
    db_session.add(case)
    db_session.commit()

    evidence = EvidenceFile(
        case_id=case.id,
        filename="test.mp4",
        original_filename="test.mp4",
        mime_type="video/mp4",
        file_size=1024,
        file_hash="fakehash",
        storage_path="path/to/test.mp4",
        uploaded_by=test_user.id
    )
    db_session.add(evidence)
    db_session.commit()

    # Need an auth token
    from app.services.auth import create_access_token
    token = create_access_token(test_user)
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=EXIF",
        headers=headers
    )
    
    assert response.status_code == 400
    assert "Unsupported file format" in response.json()["detail"]
