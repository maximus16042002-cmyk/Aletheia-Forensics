from datetime import datetime
from typing import List
from pydantic import BaseModel, ConfigDict


class EvidenceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    case_id: str
    filename: str
    original_filename: str
    mime_type: str
    file_size: int
    file_hash: str
    storage_path: str
    original_folder_path: str | None = None
    relative_path: str | None = None
    batch_upload_id: str | None = None
    uploaded_by: str
    uploaded_at: datetime


class EvidenceListResponse(BaseModel):
    evidence: List[EvidenceResponse]
