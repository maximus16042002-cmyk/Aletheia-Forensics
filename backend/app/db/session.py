from collections.abc import Generator

from sqlalchemy import create_engine, pool
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


connect_args = {"prepare_threshold": None} if "postgres" in settings.database_url else {}

engine = create_engine(
    settings.database_url,
    poolclass=pool.QueuePool,
    pool_size=5,
    max_overflow=10,
    connect_args=connect_args
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

