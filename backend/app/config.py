from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    anthropic_api_key: str = ""
    model: str = "claude-3-5-haiku-20241022"
    # Cost per 1 million tokens (USD) — update if you change the model
    input_cost_per_1m: float = 0.80
    output_cost_per_1m: float = 4.00
    llm_timeout: float = 60.0


settings = Settings()
