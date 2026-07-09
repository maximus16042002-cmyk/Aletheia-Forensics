from functools import lru_cache

from pydantic import AnyHttpUrl, Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    project_name: str = "Document Forgery & Image Tamper Detection Forensics Platform"
    version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"
    environment: str = "development"
    app_mode: str = "supabase"

    database_url: str = Field(
        default="postgresql+psycopg://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres?sslmode=require"
    )
    supabase_project_url: str = ""
    supabase_storage_enabled: bool = False
    supabase_storage_bucket: str = "forensics"

    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    default_admin_email: str = "admin@forensics.local"
    default_admin_password: str = "Admin123!"

    cors_origins: list[str | AnyHttpUrl] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://frontend:5173",
    ]

    @property
    def is_database_configured(self) -> bool:
        return "<project-ref>" not in self.database_url and "<password>" not in self.database_url


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
