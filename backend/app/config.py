from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    azure_openai_api_key: str = ""
    azure_openai_endpoint: str = ""       # e.g. https://your-resource.openai.azure.com/
    azure_openai_api_version: str = "2025-01-01-preview"
    azure_openai_deployment: str = "gpt-5.4-nano"  # your deployment name in Azure

    # Cost per 1 million tokens (USD) — update to match your Azure pricing
    input_cost_per_1m: float = 0.15
    output_cost_per_1m: float = 0.60
    llm_timeout: float = 60.0

    # PostgreSQL
    database_url: str = "postgresql+psycopg2://opsledger_user:opsledger123@localhost:5432/opsledger"

    # JWT
    jwt_secret:       str = "change-this-secret-in-production"
    jwt_expire_hours: int = 24


settings = Settings()
