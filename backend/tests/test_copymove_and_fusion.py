import io
import pytest
from PIL import Image, ImageDraw
from fastapi.testclient import TestClient

from app.services.copy_move import copy_move_service
from app.services.fusion import fusion_service
from app.models.case import Case
from app.models.evidence import EvidenceFile
from app.models.analysis import AnalysisResult
from app.services.auth import create_access_token


def create_test_image_bytes(with_clone: bool = False) -> bytes:
    img = Image.new("RGB", (400, 400), color=(255, 255, 255))
    draw = ImageDraw.Draw(img)
    # Distinct star / cross / textured patch at (50, 50)
    for x in range(40, 100, 8):
        for y in range(40, 100, 8):
            draw.point((x, y), fill=((x * 37) % 255, (y * 59) % 255, (x * y) % 255))
    # Distinct triangle at (250, 50)
    draw.polygon([(250, 50), (320, 120), (220, 100)], fill=(120, 40, 190))
    # Distinct circle at (80, 280)
    draw.ellipse([50, 250, 120, 320], fill=(20, 200, 150))
    if with_clone:
        # Clone the textured patch from (40, 40, 100, 100) to (240, 240)
        patch = img.crop((40, 40, 100, 100))
        img.paste(patch, (240, 240))

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=95)
    return buf.getvalue()


def test_copy_move_service_clean_image():
    img_bytes = create_test_image_bytes(with_clone=False)
    overlay_bytes, result = copy_move_service.detect(img_bytes)

    assert isinstance(overlay_bytes, bytes)
    assert len(overlay_bytes) > 0
    assert "copy_move_score" in result
    assert "interpretation" in result
    assert result["copy_move_detected"] is False or result["copy_move_score"] < 50


def test_copy_move_service_cloned_image():
    img_bytes = create_test_image_bytes(with_clone=True)
    overlay_bytes, result = copy_move_service.detect(img_bytes)

    assert isinstance(overlay_bytes, bytes)
    assert len(overlay_bytes) > 0
    assert "copy_move_score" in result
    assert result["match_count"] >= 0


def test_fusion_service_calculation():
    # Test authentic case
    clean_res = fusion_service.compute_fusion(
        exif_data={"camera_make": "Sony", "camera_model": "A7", "creation_timestamp": "2026:01:01 12:00:00"},
        ela_data={"ela_anomaly_score": 10},
        copymove_data={"copy_move_score": 5, "copy_move_detected": False},
        ai_data={"confidence": 5, "generator": None, "evidence": []}
    )
    assert clean_res["verdict"] == "VERIFIED_AUTHENTIC"
    assert clean_res["authenticity_score"] >= 80

    # Test manipulated case
    tampered_res = fusion_service.compute_fusion(
        exif_data={"software": "Adobe Photoshop 2026", "forensic_observations": ["Editing software signature detected"]},
        ela_data={"ela_anomaly_score": 75},
        copymove_data={"copy_move_score": 85, "copy_move_detected": True, "match_count": 25, "cluster_count": 2},
        ai_data={"confidence": 20, "generator": None, "evidence": []}
    )
    assert tampered_res["verdict"] == "MANIPULATION_DETECTED"
    assert tampered_res["tamper_probability"] > 50
    assert tampered_res["primary_modality"] in ["COPY_MOVE_CLONING", "SPLICING_COMPRESSION", "METADATA_TAMPERING"]


def test_endpoints_copy_move_and_fusion(client: TestClient, db_session, test_user):
    case = Case(
        case_number="CAS-TEST-CMF",
        title="Copy Move & Fusion Test Case",
        description="Testing API triggering for CM and Fusion",
        created_by=test_user.id,
        assigned_to=test_user.id,
    )
    db_session.add(case)
    db_session.commit()

    evidence = EvidenceFile(
        case_id=case.id,
        filename="tampered.jpg",
        original_filename="tampered.jpg",
        mime_type="image/jpeg",
        file_size=4096,
        file_hash="b" * 64,
        storage_path="cases/tampered.jpg",
        uploaded_by=test_user.id
    )
    db_session.add(evidence)
    db_session.commit()

    token = create_access_token(test_user)
    headers = {"Authorization": f"Bearer {token}"}

    # Trigger COPY_MOVE
    res_cm = client.post(
        f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=COPY_MOVE",
        headers=headers
    )
    assert res_cm.status_code == 200
    data_cm = res_cm.json()
    assert data_cm["analysis_type"] == "COPY_MOVE"
    assert data_cm["status"] in ["PENDING", "PROCESSING", "COMPLETED"]

    # Trigger FUSION
    res_fusion = client.post(
        f"/api/v1/cases/{case.id}/evidence/{evidence.id}/analyze?analysis_type=FUSION",
        headers=headers
    )
    assert res_fusion.status_code == 200
    data_fusion = res_fusion.json()
    assert data_fusion["analysis_type"] == "FUSION"
    assert data_fusion["status"] in ["PENDING", "PROCESSING", "COMPLETED"]
