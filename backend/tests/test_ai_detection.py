import io
import pytest
import numpy as np
from PIL import Image
from app.services.ai_detection import ai_detection_service
from app.services.fusion import fusion_service

def test_ai_detection_metadata_prompt():
    fake_png = b"\x89PNG\r\n\x1a\n" + b"some header" + b"tEXtparameters\x00prompt=superstar rajinikanth in cinematic lighting negative_prompt=ugly"
    res = ai_detection_service.process(fake_png, "image/png")
    assert res["verdict"] == "Likely AI Generated"
    assert res["confidence"] == 100
    assert any("prompt" in e.lower() for e in res["evidence"])

def test_ai_detection_smooth_synthetic_image():
    # Synthetic flat image with smooth gradient (characteristic of AI generation)
    img = Image.new("RGB", (300, 300), color=(180, 140, 120))
    buf = io.BytesIO()
    img.save(buf, format="WEBP")
    data = buf.getvalue()

    res = ai_detection_service.process(data, "image/webp")
    assert res["confidence"] >= 70
    assert res["verdict"] in ["Likely AI Generated", "Possibly AI Generated"]
    assert len(res["heuristics"]) >= 10

def test_fusion_with_ai_generation():
    ai_data = {
        "verdict": "Likely AI Generated",
        "confidence": 95,
        "evidence": ["Severe lack of optical sensor grain", "FFT frequency grid anomalies"],
        "generator": None
    }
    
    fusion_res = fusion_service.compute_fusion(
        exif_data={"software": "Not Available", "creation_timestamp": "Not Available"},
        ela_data={"ela_anomaly_score": 5},
        copymove_data={"copy_move_score": 0, "copy_move_detected": False},
        ai_data=ai_data,
        filename="ai_portrait.webp"
    )
    
    assert fusion_res["verdict"] == "MANIPULATION_DETECTED"
    assert fusion_res["verdict_label"] == "Synthetic / AI Generation Detected"
    assert fusion_res["primary_modality"] == "AI_GENERATION"
    assert fusion_res["tamper_probability"] >= 88
    assert fusion_res["authenticity_score"] <= 12
