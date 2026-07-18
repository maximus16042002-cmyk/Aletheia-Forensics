import json
import time
import urllib.request
import requests
import subprocess
import os

def run_verification():
    print("1. Downloading sample JPEG with EXIF...")
    sample_url = "https://github.com/ianare/exif-samples/raw/master/jpg/Canon_40D.jpg"
    image_bytes = urllib.request.urlopen(sample_url).read()
    print(f"Downloaded {len(image_bytes)} bytes")
    
    print("Setting up TestClient...")
    from fastapi.testclient import TestClient
    from app.main import app
    from app.api.v1.deps import get_db
    from app.db.session import Base
    from sqlalchemy import create_engine
    from sqlalchemy.orm import sessionmaker
    from sqlalchemy.pool import StaticPool
    
    SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    
    def override_get_db():
        try:
            db = TestingSessionLocal()
            yield db
        finally:
            db.close()
            
    from unittest.mock import patch
    patch('app.services.analysis.SessionLocal', new=TestingSessionLocal).start()
    
    # Mock Supabase storage download
    async def mock_download_file(file_path: str) -> bytes:
        return image_bytes
    patch('app.services.supabase_storage.storage_service.download_file', side_effect=mock_download_file).start()
    patch('app.services.supabase_storage.storage_service.upload_file', return_value="fake_path").start()
    
    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    
    db = TestingSessionLocal()
    from app.models.user import User
    from app.core.security import Role
    from app.services.auth import hash_password, create_access_token
    user = User(email="admin@example.com", password_hash=hash_password("admin"), role=Role.admin)
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token(user)
    db.close()
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # 3. Create Case
    case_resp = client.post("/api/v1/cases/", headers=headers, json={"title": "E2E Verification Case", "description": "Testing EXIF", "priority": "High"})
    if case_resp.status_code != 201:
        print("Failed to create case:", case_resp.text)
    case_id = case_resp.json()["id"]
    print(f"Created Case: {case_id}")
    
    # 4. Upload Evidence
    print("\nUploading evidence...")
    files = {'file': ('Canon_40D.jpg', image_bytes, 'image/jpeg')}
    upload_resp = client.post(f"/api/v1/cases/{case_id}/evidence", headers=headers, files=files)
    evidence_id = upload_resp.json()["id"]
    print(f"Uploaded Evidence: {evidence_id}")
    
    # 5. Trigger Analysis
    print("\n2. Triggering EXIF analysis...")
    trigger_resp = client.post(f"/api/v1/cases/{case_id}/evidence/{evidence_id}/analyze?analysis_type=EXIF", headers=headers)
    print(f"Trigger Response Status: {trigger_resp.status_code}")
    print(f"Trigger Response: {trigger_resp.json()}")
    
    # 6. Verify Transitions
    print("\nPolling for analysis status transitions...")
    completed_data = None
    seen_statuses = set()
    for _ in range(10):
        get_resp = client.get(f"/api/v1/cases/{case_id}/evidence/{evidence_id}/analysis", headers=headers)
        results = get_resp.json()
        if not results:
            continue
        data = results[0]
        status = data["status"]
        if status not in seen_statuses:
            print(f"Transition observed: {status}")
            seen_statuses.add(status)
            
        if status == "COMPLETED" or status == "FAILED":
            completed_data = data
            break
        time.sleep(0.5)
        
    print("\n--- EXACT FINAL API RESPONSE ---")
    print(json.dumps(completed_data, indent=2))

if __name__ == "__main__":
    run_verification()
