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

    if not settings.is_database_configured:
        raise RuntimeError(
            "DATABASE_URL must be set to the Supabase PostgreSQL connection string."
        )
