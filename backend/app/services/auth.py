from datetime import UTC, datetime, timedelta
from typing import Any

import bcrypt
from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import Role
from app.models.user import User


class AuthError(Exception):
    pass


class InvalidCredentialsError(AuthError):
    pass


class InactiveUserError(AuthError):
    pass


class InvalidTokenError(AuthError):
    pass


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(10)).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.scalar(select(User).where(User.email == email.lower()))


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = get_user_by_email(db, email)
    if user is None or not verify_password(password, user.password_hash):
        raise InvalidCredentialsError
    if not user.is_active:
        raise InactiveUserError
    return user


def create_access_token(user: User) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": user.id,
        "email": user.email,
        "role": user.role,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_refresh_token(user: User) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": user.id,
        "type": "refresh",
        "version": user.refresh_token_version,
        "iat": now,
        "exp": now + timedelta(days=settings.refresh_token_expire_days),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_token_pair(user: User) -> tuple[str, str]:
    return create_access_token(user), create_refresh_token(user)


def decode_token(token: str, expected_type: str) -> dict[str, Any]:
    try:
        payload = jwt.decode(
            token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
        )
    except JWTError as exc:
        raise InvalidTokenError from exc

    if payload.get("type") != expected_type or not payload.get("sub"):
        raise InvalidTokenError

    return payload


def refresh_tokens(db: Session, refresh_token: str) -> tuple[User, str, str]:
    payload = decode_token(refresh_token, "refresh")
    user = db.get(User, payload["sub"])
    if user is None or not user.is_active:
        raise InvalidTokenError
    if payload.get("version") != user.refresh_token_version:
        raise InvalidTokenError

    return user, *create_token_pair(user)


def revoke_refresh_tokens(db: Session, user: User) -> None:
    user.refresh_token_version += 1
    db.add(user)
    db.commit()


def ensure_role(user: User, allowed_roles: set[Role]) -> None:
    if Role(user.role) not in allowed_roles:
        raise PermissionError
