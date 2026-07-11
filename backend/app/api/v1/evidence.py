import hashlib
import os
from typing import Any
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status

from sqlalchemy.orm import Session
from app.api.v1.deps import get_current_user
from app.core.security import Role
from app.db.session import get_db
from app.models.case import Case
from app.models.evidence import EvidenceFile
from app.models.user import User
from app.schemas.evidence import EvidenceListResponse, EvidenceResponse
from app.services.supabase_storage import storage_service

router = APIRouter()

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB
ALLOWED_EXTENSIONS = {
    "jpg", "jpeg", "png", "pdf", "tiff", "bmp", "webp", 
    "docx", "xlsx", "pptx", "txt", "csv"
}

def verify_case_access(db: Session, case_id: str, user: User) -> Case:
    case = db.query(Case).filter(Case.id == case_id, Case.deleted_at.is_(None)).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    if user.role != Role.admin and case.assigned_to != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to access this case")
        
    return case

def verify_evidence_access(db: Session, evidence_id: str, user: User) -> EvidenceFile:
    evidence = db.query(EvidenceFile).filter(EvidenceFile.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    verify_case_access(db, evidence.case_id, user)
    return evidence


@router.post("/cases/{id}/evidence", response_model=EvidenceResponse, status_code=status.HTTP_201_CREATED)
async def upload_evidence(
    id: str,
    file: UploadFile = File(...),
    original_folder_path: str | None = Form(None),
    relative_path: str | None = Form(None),
    batch_upload_id: str | None = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    # 1. Verify access
    case = verify_case_access(db, id, current_user)
    
    # 2. Validate file extension
    ext = file.filename.split('.')[-1].lower() if '.' in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File type not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}")
        
    # 3. Read and validate file size & hash
    file_bytes = await file.read()
    file_size = len(file_bytes)
    
    if file_size > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="File size exceeds the 100MB limit")
        
    file_hash = hashlib.sha256(file_bytes).hexdigest()
    
    # 4. Upload to storage
    storage_path = f"{case.case_number}/{file_hash}_{file.filename}"
    await storage_service.upload_file(storage_path, file_bytes, file.content_type)
    
    # 5. Create database record
    db_obj = EvidenceFile(
        case_id=case.id,
        filename=file.filename,
        original_filename=file.filename,
        mime_type=file.content_type,
        file_size=file_size,
        file_hash=file_hash,
        storage_path=storage_path,
        original_folder_path=original_folder_path,
        relative_path=relative_path,
        batch_upload_id=batch_upload_id,
        uploaded_by=current_user.id
    )
    
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    
    return db_obj


@router.get("/cases/{id}/evidence", response_model=EvidenceListResponse)
def list_evidence(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    verify_case_access(db, id, current_user)
    
    evidence = db.query(EvidenceFile).filter(EvidenceFile.case_id == id).all()
    return EvidenceListResponse(evidence=evidence)


@router.get("/evidence/{id}", response_model=EvidenceResponse)
def get_evidence(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    evidence = verify_evidence_access(db, id, current_user)
    return evidence


@router.delete("/evidence/{id}")
async def delete_evidence(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    evidence = verify_evidence_access(db, id, current_user)
    
    # Remove from storage
    await storage_service.delete_file(evidence.storage_path)
    
    # Remove from DB
    db.delete(evidence)
    db.commit()
    
    return {"success": True}
