from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    ES_HOST: str = "http://elasticsearch:9200"
    PG_DSN: str = "postgresql+asyncpg://siem:siem@postgres:5432/siem"
    JWT_SECRET: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    DETECTION_INTERVAL_SECONDS: int = 120


settings = Settings()
