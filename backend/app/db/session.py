from collections.abc import Generator

from sqlalchemy import create_engine, pool
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    pass


is_postgres = "postgres" in settings.database_url.lower()

if is_postgres:
    engine = create_engine(
        settings.database_url,
        poolclass=pool.QueuePool,
        pool_size=5,
        max_overflow=10,
        connect_args={"prepare_threshold": None}
    )
else:
    engine = create_engine(
        settings.database_url,
        connect_args={"check_same_thread": False},
        poolclass=pool.StaticPool if ":memory:" in settings.database_url else pool.NullPool
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
