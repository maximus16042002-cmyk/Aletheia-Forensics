from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class ChainOfCustodyRecordBase(BaseModel):
    case_id: str
    evidence_id: Optional[str] = None
    user_id: str
    user_name: str
    action: str
    notes: Optional[str] = None
    previous_hash: Optional[str] = None
    current_hash: Optional[str] = None

class ChainOfCustodyRecordResponse(ChainOfCustodyRecordBase):
    id: str
    timestamp: datetime

    class Config:
        from_attributes = True
