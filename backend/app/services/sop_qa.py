import asyncio
import json
import time
from pathlib import Path
from typing import AsyncGenerator

from openai import RateLimitError, BadRequestError, APIStatusError
from fastapi import Request

from app.services.llm_client import llm_client

SOPS_DIR = Path(__file__).parent.parent.parent / "data" / "sops"


def _load_sops() -> str:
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


def _is_transient(exc: Exception) -> bool:
    if isinstance(exc, RateLimitError):
        return True
    if isinstance(exc, APIStatusError) and exc.status_code in {500, 503}:
        return True
    return False


async def stream_sop_answer(query: str, request: Request) -> AsyncGenerator[str, None]:
    yield _sse("status", {"step": "Loading SOPs..."})

    try:
        sop_content = _load_sops()
    except Exception as exc:
        yield _sse("error", {"message": f"Failed to load SOPs: {exc}"})
        return

    system_prompt = _build_system_prompt(sop_content)

    yield _sse("status", {"step": "Connecting to AI..."})

    delays = [1, 2, 4]
    start_ms = time.monotonic() * 1000
    ttft_ms: float | None = None

    for attempt in range(len(delays) + 1):
        if attempt > 0:
            wait = delays[attempt - 1]
            yield _sse("status", {"step": f"Retrying in {wait}s (attempt {attempt + 1})..."})
            await asyncio.sleep(wait)

        try:
            stream = await llm_client.stream(
                messages=[{"role": "user", "content": query}],
                system_prompt=system_prompt,
            )

            yield _sse("status", {"step": "Streaming..."})

            input_tokens = 0
            output_tokens = 0

            async for chunk in stream:
                if await request.is_disconnected():
                    yield _sse("done", "[DONE]")
                    return

                # Usage arrives in the final chunk when stream_options include_usage is set
                if chunk.usage:
                    input_tokens = chunk.usage.prompt_tokens or 0
                    output_tokens = chunk.usage.completion_tokens or 0

                if not chunk.choices:
                    continue

                text = chunk.choices[0].delta.content
                if not text:
                    continue

                if ttft_ms is None:
                    ttft_ms = time.monotonic() * 1000 - start_ms

                yield _sse("token", {"text": text})

            total_ms = time.monotonic() * 1000 - start_ms
            cost = llm_client.calculate_cost(input_tokens, output_tokens)
            yield _sse("telemetry", {
                "ttft_ms": round(ttft_ms or 0),
                "total_ms": round(total_ms),
                "input_tokens": input_tokens,
                "output_tokens": output_tokens,
                "cost_usd": round(cost, 6),
            })
            yield _sse("done", "[DONE]")
            return  # success

        except BadRequestError as exc:
            yield _sse("error", {"message": f"Bad request: {exc.message}"})
            return

        except Exception as exc:
            if _is_transient(exc) and attempt < len(delays):
                continue  # retry
            yield _sse("error", {"message": f"LLM error: {exc}"})
            return
