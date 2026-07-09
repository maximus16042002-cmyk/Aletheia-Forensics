from fastapi import APIRouter
from sqlalchemy import text

from app.core.config import settings
from app.db.session import engine

router = APIRouter(tags=["health"])


@router.get("/health")
def health() -> dict[str, str]:
    return {"status": "healthy", "service": settings.project_name}


@router.get("/health/ready")
def readiness() -> dict[str, str]:
    checks = {"status": "ready", "database": "ok"}

    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    return checks
