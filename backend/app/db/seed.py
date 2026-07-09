from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import Role
from app.db.session import SessionLocal
from app.models.user import User
from app.services.auth import get_user_by_email, hash_password


def seed_default_admin(db: Session) -> User:
    existing_user = get_user_by_email(db, settings.default_admin_email)
    if existing_user is not None:
        existing_user.role = Role.admin
        existing_user.is_active = True
        db.add(existing_user)
        db.commit()
        db.refresh(existing_user)
        return existing_user

    user = User(
        email=settings.default_admin_email.lower(),
        password_hash=hash_password(settings.default_admin_password),
        role=Role.admin,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def main() -> None:
    with SessionLocal() as db:
        user = seed_default_admin(db)
        print(f"Default admin ready: {user.email}")


if __name__ == "__main__":
    main()
