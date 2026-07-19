import hashlib
import mimetypes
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
from app.services.chain_of_custody import chain_of_custody_service

router = APIRouter()

MAX_FILE_SIZE = 100 * 1024 * 1024  # 100 MB
ALLOWED_EXTENSIONS = {
    "jpg", "jpeg", "png", "pdf", "tiff", "bmp", "webp", "avif", "heic", "heif", "gif",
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


import re

def secure_filename(filename: str) -> str:
    """Sanitize a filename to prevent path traversal and ensure URL safety."""
    # Keep only alphanumeric, dash, underscore, and dot
    filename = re.sub(r'[^a-zA-Z0-9_.-]', '_', filename)
    # Remove leading dots or slashes
    filename = filename.lstrip('._-/')
    return filename or "unnamed_file"


def resolve_mime_type(filename: str, supplied_mime_type: str | None) -> str:
    """Prefer the browser MIME type, but recover known evidence-image types when it is generic."""
    # Explicit fallback map for types that Python's mimetypes module may not know
    EXTENSION_MIME_MAP = {
        "avif": "image/avif",
        "heic": "image/heic",
        "heif": "image/heif",
        "webp": "image/webp",
        "gif": "image/gif",
    }
    
    if supplied_mime_type and supplied_mime_type != "application/octet-stream":
        return supplied_mime_type

    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext in EXTENSION_MIME_MAP:
        return EXTENSION_MIME_MAP[ext]
    
    guessed_type, _ = mimetypes.guess_type(filename)
    return guessed_type or supplied_mime_type or "application/octet-stream"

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
    safe_filename = secure_filename(file.filename)
    storage_path = f"{case.case_number}/{file_hash}_{safe_filename}"
    mime_type = resolve_mime_type(file.filename, file.content_type)
    await storage_service.upload_file(storage_path, file_bytes, mime_type)
    
    # 5. Create database record
    db_obj = EvidenceFile(
        case_id=case.id,
        filename=file.filename,
        original_filename=file.filename,
        mime_type=mime_type,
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
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case.id,
        evidence_id=db_obj.id,
        user=current_user,
        action="Evidence Uploaded",
        notes=f"Uploaded {file.filename}",
        current_hash=file_hash
    )
    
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


from pydantic import BaseModel

class SignedUrlResponse(BaseModel):
    url: str

@router.get("/evidence/{evidence_id}/url", response_model=SignedUrlResponse)
async def get_evidence_url(
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = verify_evidence_access(db, evidence_id, current_user)
    url = await storage_service.get_signed_url(evidence.storage_path)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=evidence.case_id,
        evidence_id=evidence.id,
        user=current_user,
        action="Evidence Downloaded",
        notes="Generated signed URL for evidence download"
    )
    
    return {"url": url}

@router.get("/evidence/{evidence_id}/analysis/{analysis_id}/url", response_model=SignedUrlResponse)
async def get_analysis_url(
    evidence_id: str,
    analysis_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = verify_evidence_access(db, evidence_id, current_user)
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == analysis_id, AnalysisResult.evidence_id == evidence.id).first()
    
    if not analysis or not analysis.output_file_path:
        raise HTTPException(status_code=404, detail="Analysis image not found")
        
    url = await storage_service.get_signed_url(analysis.output_file_path)
    return {"url": url}

@router.delete("/evidence/{id}")
async def delete_evidence(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = verify_evidence_access(db, id, current_user)
    
    # Remove from storage
    await storage_service.delete_file(evidence.storage_path)
    
    case_id = evidence.case_id
    filename = evidence.filename
    
    # Remove from DB
    db.delete(evidence)
    
    # Set evidence_id to None in CoC records to preserve audit trail
    from app.models.chain_of_custody import ChainOfCustodyRecord
    db.query(ChainOfCustodyRecord).filter(ChainOfCustodyRecord.evidence_id == id).update({"evidence_id": None}, synchronize_session=False)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case_id,
        user=current_user,
        action="Evidence Deleted",
        notes=f"Deleted evidence {filename}"
    )
    
    db.commit()
    
    return {"success": True}

from fastapi import BackgroundTasks
from app.models.analysis import AnalysisResult
from app.schemas.analysis import AnalysisResultResponse
from app.services.analysis import analysis_service

@router.post("/evidence/{evidence_id}/analysis/ela", response_model=AnalysisResultResponse)
def trigger_ela_analysis(
    evidence_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = verify_evidence_access(db, evidence_id, current_user)
    
    from app.services.ela import ela_service
    if evidence.mime_type not in ela_service.SUPPORTED_MIME_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format for ELA: {evidence.mime_type}"
        )

    analysis = AnalysisResult(
        evidence_id=str(evidence.id),
        analysis_type="ELA",
        status="PENDING"
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=evidence.case_id,
        evidence_id=evidence.id,
        user=current_user,
        action="Analysis Triggered",
        notes="Triggered ELA analysis"
    )

    background_tasks.add_task(analysis_service.process_analysis, analysis.id)

    return analysis

@router.post("/evidence/{evidence_id}/analysis/ai-detection", response_model=AnalysisResultResponse)
def trigger_ai_detection(
    evidence_id: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    evidence = verify_evidence_access(db, evidence_id, current_user)
    
    from app.services.ai_detection import ai_detection_service
    if evidence.mime_type not in ai_detection_service.SUPPORTED_MIME_TYPES:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format for AI detection: {evidence.mime_type}"
        )

    analysis = AnalysisResult(
        evidence_id=str(evidence.id),
        analysis_type="AI_DETECTION",
        status="PENDING"
    )
    db.add(analysis)
    db.commit()
    db.refresh(analysis)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=evidence.case_id,
        evidence_id=evidence.id,
        user=current_user,
        action="Analysis Triggered",
        notes="Triggered AI Origin Analysis"
    )

    background_tasks.add_task(analysis_service.process_analysis, analysis.id)

    return analysis

@router.get("/evidence/analysis/{analysis_id}", response_model=AnalysisResultResponse)
def get_analysis_result(
    analysis_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    analysis = db.query(AnalysisResult).filter(AnalysisResult.id == analysis_id).first()
    
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis result not found")
        
    verify_evidence_access(db, analysis.evidence_id, current_user)

    return analysis
