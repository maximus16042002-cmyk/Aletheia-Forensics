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
    return case


@router.delete("/{id}")
def delete_case(
    id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Any:
    case = get_base_query(db, current_user).filter(Case.id == id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
        
    case.deleted_at = datetime.now(timezone.utc)
    db.add(case)
    db.commit()
    return {"success": True}
