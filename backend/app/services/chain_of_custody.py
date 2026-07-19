from typing import Optional
from sqlalchemy.orm import Session

from app.models.chain_of_custody import ChainOfCustodyRecord
from app.models.user import User

class ChainOfCustodyService:
    def record_event(
        self,
        db: Session,
        case_id: str,
        user: User,
        action: str,
        evidence_id: Optional[str] = None,
        notes: Optional[str] = None,
        previous_hash: Optional[str] = None,
        current_hash: Optional[str] = None,
    ) -> ChainOfCustodyRecord:
        """
        Record a new event in the Chain of Custody.
        """
        record = ChainOfCustodyRecord(
            case_id=case_id,
            evidence_id=evidence_id,
            user_id=user.id,
            user_name=user.full_name or user.email,
            action=action,
            notes=notes,
            previous_hash=previous_hash,
            current_hash=current_hash,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

chain_of_custody_service = ChainOfCustodyService()
