import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "FORMSTEAD – Residential Concept & Feasibility Studio"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./formstead.db")
    SECRET_KEY: str = os.getenv("SECRET_KEY", "formstead-dev-secret-key-change-in-production-2026")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days
    CORS_ORIGINS: list[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:3100",
        "http://127.0.0.1:3100",
    ]


settings = Settings()
