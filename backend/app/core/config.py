from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DATABASE_URL: str
    OPENAI_API_KEY: str = ""
    ENVIRONMENT: str = "development"

    PROJECT_NAME: str = "Citi Evaluation API"
    VERSION: str = "1.0.0"
    API_V1_PREFIX: str = "/api/v1"


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
