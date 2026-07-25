from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.api.v1.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.chain_of_custody import ChainOfCustodyRecord
from app.schemas.chain_of_custody import ChainOfCustodyRecordResponse
from app.api.v1.evidence import verify_case_access

router = APIRouter(tags=["chain_of_custody"])

@router.get("", response_model=list[ChainOfCustodyRecordResponse])
def get_recent_chain_of_custody(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
    limit: int = 50
):
    from app.models.case import Case
    from app.core.security import Role
    
    query = db.query(ChainOfCustodyRecord)
    
    if current_user.role != Role.admin:
        # User can only see events for cases they are assigned to
        accessible_cases = db.query(Case.id).filter(Case.assigned_to == current_user.id).subquery()
        query = query.filter(ChainOfCustodyRecord.case_id.in_(accessible_cases))
        
    records = query.order_by(desc(ChainOfCustodyRecord.timestamp)).limit(limit).all()
    return records

@router.get("/case/{case_id}", response_model=list[ChainOfCustodyRecordResponse])
def get_case_chain_of_custody(
    case_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    verify_case_access(db, case_id, current_user)
    
    records = db.query(ChainOfCustodyRecord).filter(
        ChainOfCustodyRecord.case_id == case_id
    ).order_by(desc(ChainOfCustodyRecord.timestamp)).all()
    
    return records

@router.get("/evidence/{evidence_id}", response_model=list[ChainOfCustodyRecordResponse])
def get_evidence_chain_of_custody(
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    from app.models.evidence import EvidenceFile
    from fastapi import HTTPException
    
    evidence = db.query(EvidenceFile).filter(EvidenceFile.id == evidence_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    verify_case_access(db, evidence.case_id, current_user)
    
    records = db.query(ChainOfCustodyRecord).filter(
        ChainOfCustodyRecord.evidence_id == evidence_id
    ).order_by(desc(ChainOfCustodyRecord.timestamp)).all()
    
    return records
