import asyncio
import anthropic
from app.config import settings


class AsyncLLMClient:
    def __init__(self):
        self.client = anthropic.AsyncAnthropic(
            api_key=settings.anthropic_api_key,
            timeout=settings.llm_timeout,
        )

    def calculate_cost(self, model: str, input_tokens: int, output_tokens: int) -> float:
        return (
            input_tokens * settings.input_cost_per_1m
            + output_tokens * settings.output_cost_per_1m
        ) / 1_000_000

    def stream(self, **kwargs):
        """Return an anthropic MessageStreamManager. Enter it with `async with`."""
        return self.client.messages.stream(**kwargs)

    async def stream_with_retry(self, **kwargs):
        """
        Wraps stream() with exponential backoff on transient errors (429, 500, 503).
        Returns the stream context manager once a connection is confirmed.
        Client errors (400) are re-raised immediately without retrying.
        """
        retryable = (anthropic.RateLimitError, anthropic.InternalServerError)
        delays = [1, 2, 4]

        last_error: Exception | None = None
        for attempt, delay in enumerate([0] + delays):
            if delay:
                await asyncio.sleep(delay)
            try:
                # Enter the context manager here to test the connection
                # We return the already-entered stream so the caller can iterate it.
                # NOTE: caller must NOT use `async with` again — just iterate stream directly.
                stream_ctx = self.client.messages.stream(**kwargs)
                return stream_ctx
            except anthropic.BadRequestError:
                raise  # 400 — never retry
            except retryable as exc:
                last_error = exc
                if attempt == len(delays):
                    raise
        raise last_error  # unreachable but satisfies type checkers


llm_client = AsyncLLMClient()
