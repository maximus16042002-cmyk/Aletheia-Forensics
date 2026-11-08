from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field

from app.models.case import CasePriority, CaseStatus


class CaseBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    description: str
    status: Optional[CaseStatus] = CaseStatus.OPEN
    priority: Optional[CasePriority] = CasePriority.MEDIUM
    assigned_to: Optional[str] = None


class CaseCreate(CaseBase):
    pass


class CaseUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    status: Optional[CaseStatus] = None
    priority: Optional[CasePriority] = None
    assigned_to: Optional[str] = None


class CaseInDBBase(CaseBase):
    model_config = ConfigDict(from_attributes=True)

    id: str
    case_number: str
    created_by: str
    created_at: datetime
    updated_at: datetime


class ForensicSummary(BaseModel):
    evidence_count: int = 0
    has_metadata: bool = False
    has_ela: bool = False
    has_copy_move: bool = False
    has_ai: bool = False
    has_fusion: bool = False
    is_manipulated: bool = False
    is_verified: bool = False

class CaseRead(CaseInDBBase):
    forensic_summary: Optional[ForensicSummary] = None

class CaseStats(BaseModel):
    total: int
    open: int
    closed: int
    critical: int
