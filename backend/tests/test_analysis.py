import pytest
from sqlalchemy import select
from app.models.analysis import AnalysisResult
from app.models.evidence import EvidenceFile
from app.models.case import Case
from app.models.user import User

def test_create_analysis_result(db_session, test_user):
    # Create case
    case = Case(case_number="CASE-TEST-001", title="Test Case", description="Test Description", created_by=test_user.id, assigned_to=test_user.id)
    db_session.add(case)
    db_session.commit()

    # Create evidence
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

    # Create analysis
    analysis = AnalysisResult(
        evidence_id=evidence.id,
        analysis_type="EXIF",
        status="PENDING"
    )
    db_session.add(analysis)
    db_session.commit()

    # Verify
    stmt = select(AnalysisResult).where(AnalysisResult.evidence_id == evidence.id)
    result = db_session.execute(stmt).scalar_one_or_none()
    
    assert result is not None
    assert result.analysis_type == "EXIF"
    assert result.status == "PENDING"
    assert result.evidence.id == evidence.id
