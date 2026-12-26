from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")
    database_url: str
    secret_key: str = Field(min_length=32)
    access_token_minutes: int = 60
    upload_dir: str = "uploads"
    max_upload_mb: int = 20
    max_pages: int = 500
    cors_origins: str = "http://localhost:3000"


settings = Settings()
