import os
from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET_KEY"] = "test-secret"

from app.core.security import Role
from app.db.session import Base, get_db
from app.main import app
from app.models.user import User
from app.services.auth import hash_password

# StaticPool keeps a single shared connection so in-memory SQLite state
# is visible across the seed session and FastAPI request sessions.
engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db() -> Generator[Session, None, None]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


def seed_users(db: Session) -> None:
    db.add_all(
        [
            User(
                id="00000000-0000-0000-0000-000000000001",
                email="admin@example.com",
                password_hash=hash_password("Admin123!"),
                role=Role.admin,
                is_active=True,
            ),
            User(
                id="00000000-0000-0000-0000-000000000002",
                email="analyst@example.com",
                password_hash=hash_password("Analyst123!"),
                role=Role.analyst,
                is_active=True,
            ),
        ]
    )
    db.commit()


@pytest.fixture(autouse=True)
def reset_db() -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    with TestingSessionLocal() as db:
        seed_users(db)
    yield


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)
