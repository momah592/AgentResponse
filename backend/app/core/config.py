import os
from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings

# Find project root (go up from backend/app/core/config.py)
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent


class Settings(BaseSettings):
    # MySQL Database (used to construct DATABASE_URL)
    MYSQL_USER: str
    MYSQL_PASSWORD: str
    MYSQL_DATABASE: str
    
    # OpenAI
    OPENAI_API_KEY: str

    # Environment
    ENVIRONMENT: str = "development"

    # FastAPI
    PROJECT_NAME: str = "Citi Evaluation API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"

    # Derived database URL
    @property
    def DATABASE_URL(self) -> str:
        return f"mysql+pymysql://{self.MYSQL_USER}:{self.MYSQL_PASSWORD}@mysql:3306/{self.MYSQL_DATABASE}"
        #                                                                 ^^^^^ CHANGED: localhost → mysql

    class Config:
        env_file = str(PROJECT_ROOT / ".env")
        case_sensitive = True
        extra = "ignore"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()