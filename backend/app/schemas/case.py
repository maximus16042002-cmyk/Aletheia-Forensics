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


class CaseRead(CaseInDBBase):
    pass


class CaseStats(BaseModel):
    total: int
    open: int
    closed: int
    critical: int
