from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str
    embedding_provider: Literal["local", "gemini"] = "local"
    gemini_embedding_model: str = "gemini-embedding-001"
    secret_key: str = Field(min_length=32)
    access_token_minutes: int = 60
    upload_dir: str = "uploads"
    max_upload_mb: int = 20
    max_pages: int = 500
    cors_origins: str = "http://localhost:3000"
    gemini_api_key: SecretStr | None = None
    gemini_model: str = "gemini-3.8-flash"
    gemini_fallback_model: str = "gemini-3.5-flash-lite"
    gemini_timeout_seconds: int = 60
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    chunk_size: int = 1000
    chunk_overlap: int = 150
    top_k: int = 5
    summary_max_chars: int = 200_000

    @field_validator("database_url")
    @classmethod
    def use_psycopg(cls, url: str) -> str:
        # hosts hand out postgres:// or postgresql:// URLs
        scheme, rest = url.split("://", 1)
        return f"postgresql+psycopg://{rest}" if scheme in ("postgres", "postgresql") else url


settings = Settings()
