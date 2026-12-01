import json
import time
from pathlib import Path
from typing import AsyncGenerator

import anthropic
from fastapi import Request

from app.config import settings
from app.services.llm_client import llm_client

SOPS_DIR = Path(__file__).parent.parent.parent / "data" / "sops"


def _load_sops() -> str:
    """Read all markdown files from the sops directory and concatenate them."""
    parts = []
    for path in sorted(SOPS_DIR.glob("*.md")):
        parts.append(f"### FILE: {path.name}\n\n{path.read_text(encoding='utf-8')}")
    return "\n\n---\n\n".join(parts)


def _build_system_prompt(sop_content: str) -> str:
    return f"""You are OpsLedger AI, a procurement and operations assistant.
Your ONLY knowledge source is the Standard Operating Procedures (SOPs) provided below.

Rules:
1. Answer strictly based on the SOP content. Do not use outside knowledge.
2. If the answer is not covered by the SOPs, explicitly say: "This topic is not covered in the available SOPs."
3. When referencing a rule, cite the SOP name and section (e.g., "Per SOP-01, Rule 2...").
4. Be concise and precise. Use numbers and examples from the SOPs where relevant.

--- START OF SOPs ---

{sop_content}

--- END OF SOPs ---"""


def _sse(event: str, data) -> str:
    payload = data if isinstance(data, str) else json.dumps(data)
    return f"event: {event}\ndata: {payload}\n\n"


async def stream_sop_answer(query: str, request: Request) -> AsyncGenerator[str, None]:
    yield _sse("status", {"step": "Loading SOPs..."})

    try:
        sop_content = _load_sops()
    except Exception as exc:
        yield _sse("error", {"message": f"Failed to load SOPs: {exc}"})
        return

    system_prompt = _build_system_prompt(sop_content)

    yield _sse("status", {"step": "Connecting to AI..."})

    retryable = (anthropic.RateLimitError, anthropic.InternalServerError)
    delays = [1, 2, 4]
    start_ms = time.monotonic() * 1000
    ttft_ms: float | None = None

    for attempt in range(len(delays) + 1):
        if attempt > 0:
            wait = delays[attempt - 1]
            yield _sse("status", {"step": f"Retrying in {wait}s (attempt {attempt + 1})..."})
            await __import__("asyncio").sleep(wait)

        try:
            async with llm_client.stream(
                model=settings.model,
                max_tokens=2048,
                system=system_prompt,
                messages=[{"role": "user", "content": query}],
            ) as stream:
                yield _sse("status", {"step": "Streaming..."})

                async for token in stream.text_stream:
                    if await request.is_disconnected():
                        yield _sse("done", "[DONE]")
                        return

                    if ttft_ms is None:
                        ttft_ms = time.monotonic() * 1000 - start_ms

                    yield _sse("token", {"text": token})

                msg = await stream.get_final_message()
                total_ms = time.monotonic() * 1000 - start_ms
                cost = llm_client.calculate_cost(
                    settings.model,
                    msg.usage.input_tokens,
                    msg.usage.output_tokens,
                )
                yield _sse("telemetry", {
                    "ttft_ms": round(ttft_ms or 0),
                    "total_ms": round(total_ms),
                    "input_tokens": msg.usage.input_tokens,
                    "output_tokens": msg.usage.output_tokens,
                    "cost_usd": round(cost, 6),
                })
                yield _sse("done", "[DONE]")
                return  # success — exit retry loop

        except anthropic.BadRequestError as exc:
            yield _sse("error", {"message": f"Bad request: {exc.message}"})
            return

        except retryable as exc:
            if attempt == len(delays):
                yield _sse("error", {"message": f"LLM unavailable after retries: {exc}"})
                return
            # loop continues to next retry

        except Exception as exc:
            yield _sse("error", {"message": f"Unexpected error: {exc}"})
            return
