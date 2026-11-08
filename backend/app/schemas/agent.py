from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class AgentMessage(BaseModel):
    role: str = "user"
    content: str

class AgentChatRequest(BaseModel):
    message: str = Field(..., description="Investigator query or instruction to the forensic AI agent")
    history: Optional[List[Dict[str, str]]] = Field(default=[], description="Previous conversation messages")

class AgentChatResponse(BaseModel):
    response: str
    engine: str
    mode: str
    grounding: Optional[Dict[str, Any]] = None

class SemanticChecklistItem(BaseModel):
    category: str
    status: str
    observation: str

class AgentAuditResponse(BaseModel):
    case_id: str
    evidence_id: str
    filename: str
    file_hash: str
    tamper_probability: int
    authenticity_score: int
    verdict: str
    primary_modality: str
    semantic_checklist: List[SemanticChecklistItem]
    courtroom_admissibility: str
