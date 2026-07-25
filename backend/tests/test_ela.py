import io
from PIL import Image
from unittest.mock import patch

from app.services.ela import ela_service

def test_ela_service_generate_ela():
    # Create a simple test image in memory
    img = Image.new('RGB', (100, 100), color='red')
    img_byte_arr = io.BytesIO()
    img.save(img_byte_arr, format='JPEG')
    img_bytes = img_byte_arr.getvalue()

    ela_bytes, metadata = ela_service.generate_ela(img_bytes)
    
    assert ela_bytes is not None
    assert metadata["compression_quality"] == 95
    assert metadata["dimensions"] == "100x100"
    assert "max_difference" in metadata
    assert "average_difference" in metadata
    assert "ela_anomaly_score" in metadata
    assert "number_of_connected_high_difference_regions" in metadata


def test_trigger_ela_unsupported_format(client, db_session, test_user):
    from app.models.case import Case
    from app.models.evidence import EvidenceFile
    
    # Create test case and evidence
    case = Case(case_number="CASE-ELA-001", title="Test ELA", description="Test ELA", created_by=test_user.id, assigned_to=test_user.id)
    db_session.add(case)
    db_session.commit()

    evidence = EvidenceFile(
        case_id=case.id,
        filename="test.pdf",
        original_filename="test.pdf",
        mime_type="application/pdf",
        file_size=1024,
        file_hash="fakehashpdf",
        storage_path="path/to/test.pdf",
        uploaded_by=test_user.id
    )
    db_session.add(evidence)
    db_session.commit()

    # Need an auth token
    from app.services.auth import create_access_token
    token = create_access_token(test_user)
    headers = {"Authorization": f"Bearer {token}"}

    response = client.post(
        f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=ELA",
        headers=headers
    )
    
    assert response.status_code == 400
    assert "Unsupported file format for ELA" in response.json()["detail"]

def test_trigger_ela_success(client, db_session, test_user):
    from app.models.case import Case
    from app.models.evidence import EvidenceFile
    
    case = Case(case_number="CASE-ELA-002", title="Test ELA Success", description="Test ELA", created_by=test_user.id, assigned_to=test_user.id)
    db_session.add(case)
    db_session.commit()

    evidence = EvidenceFile(
        case_id=case.id,
        filename="test.jpg",
        original_filename="test.jpg",
        mime_type="image/jpeg",
        file_size=1024,
        file_hash="fakehashjpg",
        storage_path="path/to/test.jpg",
        uploaded_by=test_user.id
    )
    db_session.add(evidence)
    db_session.commit()
    db_session.refresh(evidence)

    from app.services.auth import create_access_token
    token = create_access_token(test_user)
    headers = {"Authorization": f"Bearer {token}"}
    with patch('app.api.v1.endpoints.analysis.analysis_service.process_analysis') as mock_process:
        response = client.post(
            f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=ELA",
            headers=headers
        )
    
    assert response.status_code == 200
    data = response.json()
    assert data["analysis_type"] == "ELA"
    assert data["status"] == "PENDING"
    
    analysis_id = data["id"]

    get_resp = client.get(f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analysis", headers=headers)
    assert get_resp.status_code == 200
    assert any(a["id"] == analysis_id for a in get_resp.json())
