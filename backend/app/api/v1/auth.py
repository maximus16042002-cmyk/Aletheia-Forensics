from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session

from app.api.v1.deps import get_current_user, require_roles
from app.core.security import Role
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, RefreshRequest, TokenPair, UserRead
from app.services.auth import (
    InactiveUserError,
    InvalidCredentialsError,
    InvalidTokenError,
    authenticate_user,
    create_token_pair,
    refresh_tokens,
    revoke_refresh_tokens,
    hash_password,
    get_user_by_email,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    import time
    from sqlalchemy import text
    from app.services.auth import get_user_by_email, verify_password
    
    t_start = time.time()
    
    # Force DB connection acquisition
    db.execute(text("SELECT 1"))
    t_db = time.time()
    
    user = get_user_by_email(db, payload.email)
    t_lookup = time.time()
    
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
        
    is_valid = verify_password(payload.password, user.password_hash)
    t_verify = time.time()
    
    if not is_valid:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="User account is inactive.")
        
    access_token, refresh_token = create_token_pair(user)
    t_jwt = time.time()
    
    resp = AuthResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserRead.model_validate(user),
    )
    t_resp = time.time()
    
    timing_str = f"DB_Acquire={(t_db - t_start)*1000:.2f}ms | Lookup={(t_lookup - t_db)*1000:.2f}ms | Verify={(t_verify - t_lookup)*1000:.2f}ms | JWT={(t_jwt - t_verify)*1000:.2f}ms | Total={(t_resp - t_start)*1000:.2f}ms"
    print(f"PROFILE_LOGIN: {timing_str}", flush=True)
    
    # Return timings in HTTP header so I can read it without Railway logs
    response.headers["X-Profile-Timings"] = timing_str
    
    return resp


@router.post("/register", response_model=UserRead, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> UserRead:
    existing_user = get_user_by_email(db, payload.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        full_name=payload.full_name,
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role=Role.investigator,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return UserRead.model_validate(user)


@router.post("/refresh", response_model=TokenPair)
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)) -> TokenPair:
    try:
        _, access_token, refresh_token = refresh_tokens(db, payload.refresh_token)
    except InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        ) from exc

    return TokenPair(access_token=access_token, refresh_token=refresh_token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> None:
    revoke_refresh_tokens(db, user)


@router.get("/me", response_model=UserRead)
def me(user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.model_validate(user)


@router.get("/admin-check", response_model=dict[str, str])
def admin_check(
    user: User = Depends(require_roles(Role.admin)),
) -> dict[str, str]:
    return {"status": "ok", "user_id": user.id}
