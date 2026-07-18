from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional, Any

class AnalysisResultBase(BaseModel):
    analysis_type: str

class AnalysisResultCreate(AnalysisResultBase):
    pass

class AnalysisResultResponse(AnalysisResultBase):
    id: str
    evidence_id: str
    status: str
    result_data: Optional[Any] = None
    output_file_path: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
