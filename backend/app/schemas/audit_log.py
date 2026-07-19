from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class AuditLogBase(BaseModel):
    user_id: Optional[str] = None
    endpoint: str
    http_method: str
    action: str
    status: int
    ip_address: Optional[str] = None

class AuditLogResponse(AuditLogBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True

class AuditLogListResponse(BaseModel):
    items: list[AuditLogResponse]
    total: int
    page: int
    size: int
