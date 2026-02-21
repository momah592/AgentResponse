from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str
    OPENAI_API_KEY: str = (
        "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"
    )
    ENVIRONMENT: str = "development"

    PROJECT_NAME: str = "Citi Evaluation API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
