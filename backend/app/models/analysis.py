from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import DateTime, ForeignKey, String, JSON
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base

class AnalysisResult(Base):
    __tablename__ = "analysis_results"

    id: Mapped[str] = mapped_column(
        String(36), primary_key=True, default=lambda: str(uuid4())
    )
    evidence_id: Mapped[str] = mapped_column(String(36), ForeignKey("evidence_files.id"), nullable=False)
    
    # E.g., 'EXIF', 'ELA'
    analysis_type: Mapped[str] = mapped_column(String(32), nullable=False)
    
    # E.g., 'PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="PENDING")
    
    result_data: Mapped[dict | list | None] = mapped_column(JSON().with_variant(JSONB, "postgresql"), nullable=True)
    
    output_file_path: Mapped[str | None] = mapped_column(String(512), nullable=True)
    error_message: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc)
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), 
        nullable=False, 
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    evidence = relationship("EvidenceFile", back_populates="analysis_results")
