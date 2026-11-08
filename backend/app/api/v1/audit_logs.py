from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.api.v1.deps import require_roles
from app.core.security import Role
from app.db.session import get_db
from app.models.user import User
from app.models.audit_log import AuditLog
from app.schemas.audit_log import AuditLogListResponse

router = APIRouter(tags=["audit_logs"])

@router.get("", response_model=AuditLogListResponse)
@router.get("/", response_model=AuditLogListResponse)
def get_audit_logs(
    user_id: Optional[str] = Query(None),
    action: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(Role.admin))
):
    query = db.query(AuditLog)
    
    if user_id:
        query = query.filter(AuditLog.user_id == user_id)
    if action:
        query = query.filter(AuditLog.action.ilike(f"%{action}%"))
        
    total = query.count()
    items = query.order_by(desc(AuditLog.timestamp)).offset((page - 1) * size).limit(size).all()
    
    return AuditLogListResponse(
        items=items,
        total=total,
        page=page,
        size=size
    )
