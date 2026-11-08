from datetime import datetime, timezone
from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import func, or_

from app.api.v1.deps import get_current_user
from app.core.security import Role
from app.db.session import get_db
from app.models.case import Case, CasePriority, CaseStatus
from app.models.user import User
from app.schemas.case import CaseCreate, CaseRead, CaseStats, CaseUpdate
from app.services.chain_of_custody import chain_of_custody_service

router = APIRouter()

def generate_case_number(db: Session) -> str:
    current_year = datetime.now(timezone.utc).year
    prefix = f"CAS-{current_year}-"
    
    # Get the latest case number for the current year
    latest_case = db.query(Case).filter(Case.case_number.like(f"{prefix}%")).order_by(Case.case_number.desc()).first()
    
    if not latest_case:
        return f"{prefix}0001"
        
    try:
        sequence_part = latest_case.case_number.split("-")[-1]
        next_sequence = int(sequence_part) + 1
        return f"{prefix}{next_sequence:04d}"
    except (ValueError, IndexError):
        # Fallback if something weird is in the DB
        return f"{prefix}0001"


def get_base_query(db: Session, user: User):
    query = db.query(Case).filter(Case.deleted_at.is_(None))
    if user.role != Role.admin:
        query = query.filter(Case.assigned_to == user.id)
    return query

from app.models.evidence import EvidenceFile
from app.models.analysis import AnalysisResult
from app.schemas.case import ForensicSummary

def attach_forensic_summary(db: Session, cases: list[Case]) -> None:
    if not cases:
        return
    case_ids = [c.id for c in cases]
    evidence_files = db.query(EvidenceFile).filter(EvidenceFile.case_id.in_(case_ids)).all()
    evidence_ids = [e.id for e in evidence_files]
    
    analyses = []
    if evidence_ids:
        analyses = db.query(AnalysisResult).filter(AnalysisResult.evidence_id.in_(evidence_ids)).all()
        
    for case in cases:
        case_evidence = [e for e in evidence_files if e.case_id == case.id]
        case_evidence_ids = {e.id for e in case_evidence}
        case_analyses = [a for a in analyses if a.evidence_id in case_evidence_ids]
        
        has_metadata = any(a.analysis_type == "EXIF" and a.status == "COMPLETED" for a in case_analyses)
        has_ela = any(a.analysis_type == "ELA" and a.status == "COMPLETED" for a in case_analyses)
        has_copy_move = any(a.analysis_type == "COPY_MOVE" and a.status == "COMPLETED" for a in case_analyses)
        has_ai = any(a.analysis_type == "AI_DETECTION" and a.status == "COMPLETED" for a in case_analyses)
        has_fusion = any(a.analysis_type == "FUSION" and a.status == "COMPLETED" for a in case_analyses)
        
        is_manipulated = False
        for a in case_analyses:
            if a.status == "COMPLETED" and a.result_data:
                if a.analysis_type == "AI_DETECTION" and a.result_data.get("verdict") == "Likely AI Generated":
                    is_manipulated = True
                elif a.analysis_type == "ELA" and a.result_data.get("ela_anomaly_score", 0) > 60:
                    is_manipulated = True
                elif a.analysis_type == "COPY_MOVE" and a.result_data.get("copy_move_score", 0) > 60:
                    is_manipulated = True
                elif a.analysis_type == "FUSION" and a.result_data.get("verdict") == "MANIPULATION_DETECTED":
                    is_manipulated = True
                    
        is_verified = not is_manipulated and (has_metadata or has_ela or has_ai or has_copy_move or has_fusion)
        
        case.forensic_summary = ForensicSummary(
            evidence_count=len(case_evidence),
            has_metadata=has_metadata,
            has_ela=has_ela,
            has_copy_move=has_copy_move,
            has_ai=has_ai,
            has_fusion=has_fusion,
            is_manipulated=is_manipulated,
            is_verified=is_verified
        )


@router.post("", response_model=CaseRead, status_code=status.HTTP_201_CREATED)
def create_case(
    *,
    db: Session = Depends(get_db),
    case_in: CaseCreate,
    current_user: User = Depends(get_current_user),
) -> Any:
    case_number = generate_case_number(db)
    
    db_obj = Case(
        case_number=case_number,
        title=case_in.title,
        description=case_in.description,
        status=case_in.status,
        priority=case_in.priority,
        created_by=current_user.id,
        assigned_to=case_in.assigned_to,
    )
    db.add(db_obj)
    db.commit()
    db.refresh(db_obj)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=db_obj.id,
        user=current_user,
        action="Case Created",
        notes=f"Created case {db_obj.case_number}"
    )
    
    attach_forensic_summary(db, [db_obj])
    return db_obj


@router.get("", response_model=List[CaseRead])
def read_cases(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    search: Optional[str] = None,
    status: Optional[CaseStatus] = None,
    priority: Optional[CasePriority] = None,
    current_user: User = Depends(get_current_user),
) -> Any:
    query = get_base_query(db, current_user)
    
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Case.title.ilike(search_filter),
                Case.case_number.ilike(search_filter)
            )
        )
    if status:
        query = query.filter(Case.status == status)
    if priority:
        query = query.filter(Case.priority == priority)
        
    query = query.order_by(Case.created_at.desc())
    cases = query.offset(skip).limit(limit).all()
    attach_forensic_summary(db, cases)
    return cases


@router.get("/stats", response_model=CaseStats)
def get_case_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    query = get_base_query(db, current_user)
    
    total = query.count()
    open_cases = query.filter(Case.status == CaseStatus.OPEN).count()
    closed_cases = query.filter(Case.status.in_([CaseStatus.COMPLETED, CaseStatus.ARCHIVED])).count()
    critical_cases = query.filter(Case.priority == CasePriority.CRITICAL).count()
    
    return CaseStats(
        total=total,
        open=open_cases,
        closed=closed_cases,
        critical=critical_cases
    )


@router.get("/{id}", response_model=CaseRead)
def read_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    attach_forensic_summary(db, [case])
    return case


@router.put("/{id}", response_model=CaseRead)
def update_case(
    id: str,
    case_in: CaseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    update_data = case_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(case, field, value)
        
    db.add(case)
    db.commit()
    db.refresh(case)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case.id,
        user=current_user,
        action="Case Updated",
        notes="Case details modified"
    )
    
    attach_forensic_summary(db, [case])
    return case


from app.models.evidence import EvidenceFile
from app.models.analysis import AnalysisResult
from app.services.supabase_storage import storage_service

@router.delete("/{id}")
async def delete_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    # Gather evidence and analysis objects
    evidence_files = db.query(EvidenceFile).filter(EvidenceFile.case_id == id).all()
    evidence_ids = [e.id for e in evidence_files]
    
    storage_paths_to_delete = []
    
    if evidence_ids:
        analyses = db.query(AnalysisResult).filter(AnalysisResult.evidence_id.in_(evidence_ids)).all()
        for analysis in analyses:
            if analysis.output_file_path:
                storage_paths_to_delete.append(analysis.output_file_path)
                
        # Delete analysis rows
        db.query(AnalysisResult).filter(AnalysisResult.evidence_id.in_(evidence_ids)).delete(synchronize_session=False)

    for ev in evidence_files:
        if ev.storage_path:
            storage_paths_to_delete.append(ev.storage_path)
            
    # Delete evidence rows
    db.query(EvidenceFile).filter(EvidenceFile.case_id == id).delete(synchronize_session=False)
        
    from app.models.chain_of_custody import ChainOfCustodyRecord
    db.query(ChainOfCustodyRecord).filter(ChainOfCustodyRecord.case_id == id).delete(synchronize_session=False)
        
    # Hard delete the case
    db.delete(case)
    
    # Commit database changes first
    db.commit()
    
    # Delete from storage
    for path in storage_paths_to_delete:
        try:
            await storage_service.delete_file(path)
        except Exception as e:
            print(f"[ERROR] Failed to delete storage object {path}: {e}")
    
    return {"success": True}


@router.post("/{id}/archive", response_model=CaseRead)
def archive_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    case.status = CaseStatus.ARCHIVED
    db.add(case)
    db.commit()
    db.refresh(case)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case.id,
        user=current_user,
        action="Case Archived",
        notes="Case moved to archive"
    )
    
    attach_forensic_summary(db, [case])
    return case


@router.post("/{id}/restore", response_model=CaseRead)
def restore_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    case.status = CaseStatus.OPEN
    db.add(case)
    db.commit()
    db.refresh(case)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case.id,
        user=current_user,
        action="Case Restored",
        notes="Case restored from archive"
    )
    
    attach_forensic_summary(db, [case])
    return case


@router.post("/{id}/duplicate", response_model=CaseRead)
def duplicate_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    original_case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not original_case:
        raise HTTPException(status_code=404, detail="Case not found")
    
    case_number = generate_case_number(db)
    
    new_case = Case(
        case_number=case_number,
        title=f"{original_case.title} - Copy",
        description=original_case.description,
        status=CaseStatus.OPEN,
        priority=original_case.priority,
        created_by=current_user.id,
        assigned_to=original_case.assigned_to,
    )
    db.add(new_case)
    db.commit()
    db.refresh(new_case)
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=new_case.id,
        user=current_user,
        action="Case Created",
        notes=f"Case duplicated from {original_case.case_number}"
    )
    
    attach_forensic_summary(db, [new_case])
    return new_case


@router.get("/{id}/export")
def export_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    evidence_files = db.query(EvidenceFile).filter(EvidenceFile.case_id == id).all()
    evidence_ids = [e.id for e in evidence_files]
    analyses = []
    if evidence_ids:
        analyses = db.query(AnalysisResult).filter(AnalysisResult.evidence_id.in_(evidence_ids)).all()
        
    export_data = {
        "case": {
            "id": case.id,
            "case_number": case.case_number,
            "title": case.title,
            "description": case.description,
            "status": case.status,
            "priority": case.priority,
            "created_by": case.created_by,
            "assigned_to": case.assigned_to,
            "created_at": case.created_at.isoformat(),
        },
        "evidence": [
            {
                "id": ev.id,
                "filename": ev.filename,
                "original_filename": ev.original_filename,
                "mime_type": ev.mime_type,
                "file_size": ev.file_size,
                "file_hash": ev.file_hash,
                "uploaded_at": ev.uploaded_at.isoformat()
            } for ev in evidence_files
        ],
        "analysis": [
            {
                "id": a.id,
                "evidence_id": a.evidence_id,
                "analysis_type": a.analysis_type,
                "status": a.status,
                "result_data": a.result_data,
                "created_at": a.created_at.isoformat()
            } for a in analyses
        ]
    }
    
    chain_of_custody_service.record_event(
        db=db,
        case_id=case.id,
        user=current_user,
        action="Case Exported",
        notes="Case data exported as JSON"
    )
    
    return export_data
