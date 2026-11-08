from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from uuid import UUID

from app.api.v1.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.case import Case
from app.models.evidence import EvidenceFile
from app.models.analysis import AnalysisResult
from app.schemas.analysis import AnalysisResultResponse
from app.services.analysis import analysis_service
from app.services.chain_of_custody import chain_of_custody_service

router = APIRouter()

@router.post("/cases/{case_id}/evidence/{evidence_id}/analyze", response_model=AnalysisResultResponse)
def trigger_analysis(
    case_id: UUID,
    evidence_id: UUID,
    background_tasks: BackgroundTasks,
    analysis_type: str = "EXIF",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    case = db.query(Case).filter(Case.id == str(case_id)).first()
    if not case:
        raise HTTPException(status_code=404, detail={"error_code": "CASE_NOT_FOUND", "message": "Case not found"})

    evidence = db.query(EvidenceFile).filter(
        EvidenceFile.id == str(evidence_id),
        EvidenceFile.case_id == str(case_id)
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail={"error_code": "EVIDENCE_NOT_FOUND", "message": "Evidence file could not be found."})
        
    SUPPORTED_TYPES = {"EXIF", "ELA", "AI_DETECTION", "COPY_MOVE", "FUSION"}
    if analysis_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=400, detail={"error_code": "UNSUPPORTED_ANALYSIS", "message": f"Analysis type '{analysis_type}' is not supported."})

    if analysis_type == "ELA":
        from app.services.ela import ela_service
        if evidence.mime_type not in ela_service.SUPPORTED_MIME_TYPES:
            raise HTTPException(
                status_code=400, 
                detail={"error_code": "UNSUPPORTED_FORMAT", "message": f"Unsupported file format for ELA: {evidence.mime_type}"}
            )
    elif analysis_type == "COPY_MOVE":
        from app.services.copy_move import copy_move_service
        if evidence.mime_type not in copy_move_service.SUPPORTED_MIME_TYPES:
            raise HTTPException(
                status_code=400, 
                detail={"error_code": "UNSUPPORTED_FORMAT", "message": f"Unsupported file format for Copy-Move: {evidence.mime_type}"}
            )
    elif analysis_type == "FUSION":
        pass
    elif evidence.mime_type not in analysis_service.SUPPORTED_MIME_TYPES:
        raise HTTPException(
            status_code=400, 
            detail={"error_code": "UNSUPPORTED_FORMAT", "message": f"Unsupported file format for analysis: {evidence.mime_type}"}
        )

    # Check for duplicate analysis
    existing_analysis = db.query(AnalysisResult).filter(
        AnalysisResult.evidence_id == str(evidence.id),
        AnalysisResult.analysis_type == analysis_type
    ).order_by(AnalysisResult.created_at.desc()).first()
    
    if existing_analysis and existing_analysis.status in ["PENDING", "PROCESSING", "COMPLETED"]:
        return existing_analysis

    # Create pending analysis result
    analysis = AnalysisResult(
        evidence_id=str(evidence.id),
        analysis_type=analysis_type,
        status="PENDING"
    )
    db.add(analysis)
    try:
        db.commit()
        db.refresh(analysis)
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail={"error_code": "DB_ERROR", "message": f"Failed to create analysis: {str(e)}"})

    
    chain_of_custody_service.record_event(
        db=db,
        case_id=str(case_id),
        evidence_id=str(evidence_id),
        user=current_user,
        action="Analysis Triggered",
        notes=f"Triggered {analysis_type} analysis"
    )

    # Enqueue background task
    background_tasks.add_task(analysis_service.process_analysis, analysis.id)

    return analysis

@router.get("/cases/{case_id}/evidence/{evidence_id}/analysis", response_model=list[AnalysisResultResponse])
def get_analysis_results(
    case_id: UUID,
    evidence_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    case = db.query(Case).filter(Case.id == str(case_id)).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")

    evidence = db.query(EvidenceFile).filter(
        EvidenceFile.id == str(evidence_id),
        EvidenceFile.case_id == str(case_id)
    ).first()
    
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")

    results = db.query(AnalysisResult)\
        .filter(AnalysisResult.evidence_id == str(evidence.id))\
        .order_by(AnalysisResult.created_at.desc())\
        .all()
    return results
