from datetime import datetime, timezone
from io import BytesIO
from unittest.mock import AsyncMock

from PIL import Image
from pypdf import PdfReader


def test_download_investigation_report_includes_case_evidence_and_findings(client, db_session, test_user, monkeypatch, tmp_path):
    from app.services import reporting as reporting_module
    from app.models.analysis import AnalysisResult
    from app.models.case import Case
    from app.models.evidence import EvidenceFile
    from app.services.auth import create_access_token

    case = Case(
        case_number="CAS-2026-REPORT",
        title="Report verification",
        description="Verify completed forensic findings are represented in the report.",
        created_by=test_user.id,
        assigned_to=test_user.id,
    )
    db_session.add(case)
    db_session.commit()
    evidence = EvidenceFile(
        case_id=case.id,
        filename="sample.jpg",
        original_filename="sample.jpg",
        mime_type="image/jpeg",
        file_size=2048,
        file_hash="a" * 64,
        storage_path="reports/sample.jpg",
        uploaded_by=test_user.id,
        uploaded_at=datetime.now(timezone.utc),
    )
    db_session.add(evidence)
    db_session.commit()
    db_session.add_all([
        AnalysisResult(
            evidence_id=evidence.id,
            analysis_type="EXIF",
            status="COMPLETED",
            result_data={"camera_make": "Aletheia Camera", "software": "Not Available"},
        ),
        AnalysisResult(
            evidence_id=evidence.id,
            analysis_type="ELA",
            status="COMPLETED",
            result_data={"interpretation": "Possible Manipulation Detected", "ela_anomaly_score": 42},
            output_file_path="reports/ela.jpg",
        ),
    ])
    db_session.commit()
    image_buffer = BytesIO()
    Image.new("RGB", (120, 80), color="orange").save(image_buffer, format="JPEG")
    monkeypatch.setattr(reporting_module.storage_service, "download_file", AsyncMock(return_value=image_buffer.getvalue()))

    token = create_access_token(test_user)
    response = client.get(f"/api/v1/cases/{case.id}/report", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("application/pdf")
    assert response.headers["content-disposition"].endswith('aletheia-investigation-CAS-2026-REPORT.pdf"')
    (tmp_path / "report-preview.pdf").write_bytes(response.content)
    reader = PdfReader(BytesIO(response.content))
    text = "\n".join(page.extract_text() or "" for page in reader.pages)
    assert "Report verification" in text
    assert "sample.jpg" in text
    assert "Possible Manipulation Detected" in text
    assert "supportive evidence only" in text
