from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from uuid import UUID

from app.api.v1.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.case import Case
from app.models.evidence import EvidenceFile
from app.schemas.agent import AgentChatRequest, AgentChatResponse, AgentAuditResponse
from app.services.forensic_agent import forensic_agent_service

router = APIRouter()

def verify_access(db: Session, case_id: str, evidence_id: str, user: User) -> tuple[Case, EvidenceFile]:
    case = db.query(Case).filter(Case.id == case_id, Case.deleted_at.is_(None)).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    evidence = db.query(EvidenceFile).filter(EvidenceFile.id == evidence_id, EvidenceFile.case_id == case_id).first()
    if not evidence:
        raise HTTPException(status_code=404, detail="Evidence not found")
        
    return case, evidence

@router.post("/cases/{case_id}/evidence/{evidence_id}/agent/chat", response_model=AgentChatResponse)
async def chat_with_agent(
    case_id: str,
    evidence_id: str,
    payload: AgentChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Submits a forensic query or analytical task to the Forensic AI Agent.
    """
    verify_access(db, case_id, evidence_id, current_user)
    
    result = await forensic_agent_service.chat(
        db=db,
        case_id=case_id,
        evidence_id=evidence_id,
        user_message=payload.message,
        history=payload.history
    )
    return result

@router.get("/cases/{case_id}/evidence/{evidence_id}/agent/audit", response_model=AgentAuditResponse)
async def get_agent_audit(
    case_id: str,
    evidence_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Retrieves an autonomous judicial briefing & semantic audit checklist from the Forensic AI Agent.
    """
    verify_access(db, case_id, evidence_id, current_user)
    
    audit_data = await forensic_agent_service.audit(
        db=db,
        case_id=case_id,
        evidence_id=evidence_id
    )
    return audit_data
