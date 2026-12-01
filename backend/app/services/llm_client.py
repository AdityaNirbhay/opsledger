from openai import AsyncAzureOpenAI, RateLimitError, BadRequestError, APIStatusError
from app.config import settings


class AsyncLLMClient:
    def __init__(self):
        self.client = AsyncAzureOpenAI(
            api_key=settings.azure_openai_api_key,
            azure_endpoint=settings.azure_openai_endpoint,
            api_version=settings.azure_openai_api_version,
            timeout=settings.llm_timeout,
        )

    def calculate_cost(self, input_tokens: int, output_tokens: int) -> float:
        return (
            input_tokens * settings.input_cost_per_1m
            + output_tokens * settings.output_cost_per_1m
        ) / 1_000_000

    async def stream(self, messages: list, system_prompt: str):
        """Return an async streaming chat completion."""
        return await self.client.chat.completions.create(
            model=settings.azure_openai_deployment,
            messages=[{"role": "system", "content": system_prompt}] + messages,
            max_completion_tokens=2048,
            stream=True,
            stream_options={"include_usage": True},
        )


llm_client = AsyncLLMClient()
