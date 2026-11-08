from functools import lru_cache

from pydantic import AnyHttpUrl, Field, model_validator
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
    supabase_service_role_key: str = ""
    supabase_storage_enabled: bool = False
    supabase_storage_bucket: str = "forensics"

    # AI Agent & ML Settings
    gemini_api_key: str = Field(default="", alias="GEMINI_API_KEY")
    gemini_model: str = "gemini-2.5-flash"
    ml_model_path: str = "models/deepfake_detector.onnx"
    ml_enabled: bool = True

    jwt_secret_key: str = "change-me-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    refresh_token_expire_days: int = 7
    default_admin_email: str = "admin@aletheia.ai"
    default_admin_password: str = "Admin123!"

    cors_origins: list[str] = Field(
        default=[
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://frontend:5173",
        ]
    )

    ela_jpeg_quality: int = 95

    @property
    def is_database_configured(self) -> bool:
        unconfigured_strings = ["<project-ref>", "<password>", "%3Cproject-ref%3E", "%3Cpassword%3E"]
        return not any(s in self.database_url for s in unconfigured_strings)

    @model_validator(mode="before")
    @classmethod
    def assemble_cors_origins(cls, data: dict) -> dict:
        if isinstance(data.get("cors_origins"), str):
            origins = [item.strip() for item in data["cors_origins"].split(",") if item.strip()]
            data["cors_origins"] = origins
        return data

    @model_validator(mode="after")
    def replace_postgres_scheme(self) -> "Settings":
        if self.database_url:
            from sqlalchemy.engine.url import make_url
            import urllib.parse
            
            # Ensure proper psycopg scheme
            url_str = self.database_url
            if url_str.startswith("postgresql://"):
                url_str = url_str.replace("postgresql://", "postgresql+psycopg://", 1)
                
            try:
                url = make_url(url_str)
                
                # Fix Supabase specific connection issues
                if url.host and "supabase" in url.host:
                    # 1. Enforce sslmode=require
                    query = dict(url.query)
                    if "sslmode" not in query:
                        query["sslmode"] = "require"
                        url = url.set(query=query)
                        
                    # 2. Fix IPv4 deprecation by switching port 5432 to 6543 (connection pooler)
                    if url.host == "db.yypalitmberjtjhcyyif.supabase.co":
                        url = url.set(host="aws-1-ap-south-1.pooler.supabase.com", port=6543)
                        if url.username == "postgres":
                            url = url.set(username="postgres.yypalitmberjtjhcyyif")
                    elif url.port == 5432:
                        url = url.set(port=6543)
                        
                # render_as_string() safely URL-encodes the password if it contains special characters
                self.database_url = url.render_as_string(hide_password=False)
            except Exception:
                # If parsing fails, fall back to basic string replacement
                if "supabase.co" in self.database_url and "sslmode=require" not in self.database_url:
                    sep = "&" if "?" in self.database_url else "?"
                    self.database_url = f"{self.database_url}{sep}sslmode=require"
                    
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
