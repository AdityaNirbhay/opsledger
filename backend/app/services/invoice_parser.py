from __future__ import annotations

import json

from fastapi import HTTPException
from pydantic import ValidationError

from app.schemas.invoice import InvoiceParseResponse, ParsedInvoice, TelemetryInfo
from app.services.llm_client import llm_client

_MAX_RETRIES = 3

_SYSTEM_PROMPT = """You are an invoice data extraction specialist.
Extract all invoice fields from the provided text and return a single JSON object.

The JSON must conform to this exact schema (use null for absent optional fields):
{schema}

Rules:
- Return ONLY the raw JSON object — no markdown fences, no explanation, no extra keys
- line_items must contain at least one entry
- All numeric amounts must be floating-point numbers
- Do not include the "warnings" field
"""


async def parse_invoice_document(
    raw_text: str, filename: str | None = None
) -> InvoiceParseResponse:
    schema_json = json.dumps(ParsedInvoice.model_json_schema(), indent=2)
    system_prompt = _SYSTEM_PROMPT.format(schema=schema_json)

    total_input_tokens = 0
    total_output_tokens = 0
    total_latency_ms = 0.0
    total_cost_usd = 0.0
    last_error: str | None = None

    messages: list[dict] = [
        {"role": "user", "content": f"Extract invoice data from the following text:\n\n{raw_text}"}
    ]

    for attempt in range(1, _MAX_RETRIES + 1):
        result = await llm_client.complete(messages, system_prompt)

        total_input_tokens += result["input_tokens"]
        total_output_tokens += result["output_tokens"]
        total_latency_ms += result["latency_ms"]
        total_cost_usd += result["cost_usd"]

        content = result["content"].strip()
        # Strip markdown code fences the model may add despite instructions
        if content.startswith("```"):
            lines = content.splitlines()
            content = "\n".join(
                lines[1:-1] if lines[-1].strip() == "```" else lines[1:]
            ).strip()

        try:
            parsed_dict = json.loads(content)
            parsed_invoice = ParsedInvoice.model_validate(parsed_dict)

            return InvoiceParseResponse(
                parsed_invoice=parsed_invoice,
                raw_text_preview=raw_text[:500],
                attempts_used=attempt,
                warnings=parsed_invoice.warnings,
                telemetry=TelemetryInfo(
                    latency_ms=round(total_latency_ms, 1),
                    input_tokens=total_input_tokens,
                    output_tokens=total_output_tokens,
                    cost_usd=round(total_cost_usd, 8),
                ),
            )
        except (json.JSONDecodeError, ValidationError) as exc:
            last_error = str(exc)
            # Feed the failed response and error back so the model can self-correct
            messages.append({"role": "assistant", "content": result["content"]})
            messages.append(
                {
                    "role": "user",
                    "content": (
                        f"That response failed validation with the following error:\n{last_error}\n\n"
                        "Please fix the issues and return only a valid JSON object."
                    ),
                }
            )

    raise HTTPException(
        status_code=422,
        detail=f"Invoice parsing failed after {_MAX_RETRIES} attempts. Last error: {last_error}",
    )
