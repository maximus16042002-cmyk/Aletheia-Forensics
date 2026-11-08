from app.core.config import settings


def validate_startup() -> None:
    required_values = {
        "DATABASE_URL": settings.database_url,
        "JWT_SECRET_KEY": settings.jwt_secret_key,
    }

    missing = [name for name, value in required_values.items() if not value]
    if missing:
        missing_names = ", ".join(missing)
        raise RuntimeError(f"Missing required configuration values: {missing_names}")

    if not settings.is_database_configured and "sqlite" not in settings.database_url:
        if settings.app_mode in ["local", "sqlite", "dev"]:
            from app.db.base import Base
            from app.db.session import engine, SessionLocal
            from app.db.seed import seed_default_admin
            Base.metadata.create_all(bind=engine)
            with SessionLocal() as db:
                seed_default_admin(db)
        else:
            raise RuntimeError(
                "DATABASE_URL must be set to the Supabase PostgreSQL connection string, or set APP_MODE=local / DATABASE_URL=sqlite:///aletheia_dev.db."
            )
