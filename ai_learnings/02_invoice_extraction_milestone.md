# Invoice Extraction & Validation — What We Built and Why It Matters

**Project:** OpsLedger AI — Milestone 2 (Days 3–5)
**Author:** Aditya Nirbhay
**Date:** 2026-12-03

---

## Preface

This document captures the AI engineering knowledge built while implementing the
Invoice Extraction & Validation Workbench. Each section answers:
**"Why does a good AI Engineer need to know this?"**

---

## 1. Structured Output Extraction — LLMs as Parsers

The core challenge of Milestone 2: **getting an LLM to return machine-readable data,
not prose**.

### The naive approach (broken)

Ask the model to "describe" the invoice → get a paragraph of text → try to regex it.
This fails on real invoices: amounts appear in different formats, fields are missing,
descriptions span multiple lines.

### The correct approach

1. Define a strict Pydantic schema (`ParsedInvoice`) that describes exactly what you want.
2. Call `model.model_json_schema()` to get a JSON Schema object — the same standard
   used by OpenAPI, TypeScript, and most LLM tool-calling frameworks.
3. Embed that schema verbatim in the system prompt: *"Return a JSON object matching
   this exact schema."*
4. `json.loads()` + `model.model_validate()` the response.

The model has been trained on millions of JSON files and understands JSON Schema.
Giving it the schema dramatically improves compliance.

```python
schema_json = json.dumps(ParsedInvoice.model_json_schema(), indent=2)
system_prompt = f"Return a JSON object matching:\n{schema_json}"
```

### Why Pydantic v2 specifically?

Pydantic v2 (the rewrite in Rust) gives us:
- `model_json_schema()` — standard JSON Schema output
- `model_validate(dict)` — strict type coercion + validation in one call
- `@model_validator(mode="after")` — post-construction hooks for cross-field logic
- Clear `ValidationError` messages the LLM can read and self-correct from

---

## 2. Retry-on-Validation-Error — Closing the Feedback Loop

LLMs make mistakes. A well-engineered extraction pipeline treats validation failure
as a signal to send back to the model, not a terminal error.

### The pattern

```
attempt 1:
  → send invoice text
  ← model returns JSON
  → json.loads() fails  (maybe model added markdown fences)
  → append failure message to conversation history
attempt 2:
  → "That response failed: JSONDecodeError..."
  ← model returns corrected JSON
  → model_validate() passes ✓
```

We pass the **actual failed response** back as an `assistant` turn, then the error as
the next `user` turn. This gives the model full context: *here is what I said, here is
why it was wrong, please fix it.*

```python
messages.append({"role": "assistant", "content": result["content"]})
messages.append({"role": "user", "content": f"Validation error: {last_error}\nFix and return valid JSON."})
```

### Why up to 3 attempts?

- Attempt 1: clean shot. Most real invoices parse on the first try.
- Attempt 2: handles markdown fences, wrong field types, missing required fields.
- Attempt 3: catches edge cases from ambiguous real-world formatting.
- Beyond 3: you're hitting a document the model genuinely can't parse. Return a 422
  with the error — don't loop forever and burn tokens.

### Aggregating telemetry across attempts

Each attempt costs tokens. Sum them all so the user sees the true cost of the parse:

```python
total_input_tokens += result["input_tokens"]
total_cost_usd += result["cost_usd"]
```

---

## 3. Math Validation — Why Real Invoices Have Errors

The `@model_validator(mode="after")` on `ParsedInvoice` checks three things:

```
1. quantity × unit_price  ≈  line_total         (per line item)
2. sum(line_totals)       ≈  subtotal
3. subtotal + tax_amount  ≈  total_amount
```

### Why a tolerance of 1.0 and not 0.0?

Real invoices have rounding errors. A vendor might calculate:
- Each line to 2 decimal places
- Then sum rounded values, accumulating ±0.01 per line
- With 50 line items this reaches ±0.50 easily

A tolerance of 1.0 currency unit lets legitimate invoices through while still catching
real typos like a total off by 100 (a common transposition error: 1,180 typed as 1,280).

### Warnings, not rejections

The validator *appends* to `warnings` rather than raising an exception. This is the
right design for real-world document processing:

- The human reviewing the invoice should see the discrepancy and decide
- An automated rejection would block legitimate invoices with minor rounding
- The warnings surface clearly in the UI (amber alert box)

```python
@model_validator(mode="after")
def check_math(self) -> ParsedInvoice:
    if abs(computed_total - self.total_amount) > self._TOLERANCE:
        self.warnings.append(f"subtotal+tax ({computed_total}) ≠ total_amount ({self.total_amount})")
    return self   # always returns — never rejects
```

---

## 4. FastAPI File Upload — Multipart vs JSON

FastAPI handles two fundamentally different request formats:

| Format | Content-Type | Use case |
|--------|-------------|----------|
| JSON body | `application/json` | Programmatic API clients |
| Multipart form | `multipart/form-data` | Browser file uploads |

You **cannot mix** `File()` and JSON `Body()` in the same FastAPI endpoint —
multipart and JSON are encoded completely differently at the HTTP level.

Solution: expose two endpoints.

```python
# Browser uploads — FormData with optional file
POST /api/v1/invoices/parse       # File(None) + Form(None)

# API clients — JSON body
POST /api/v1/invoices/parse/text  # Body({"invoice_text": "..."})
```

The frontend always uses `FormData` (the browser-native way), so it hits the first endpoint.

### Why `python-multipart`?

FastAPI relies on `python-multipart` to parse `multipart/form-data` bodies. Without it,
`File()` and `Form()` parameters silently fail. It's a hidden dependency — always add it
to requirements when you use file uploads.

---

## 5. PDF Text Extraction — pypdf

PDF is not plain text. It is a binary format describing *where* to draw glyphs on a page.
`pypdf.PdfReader` reconstructs text from the glyph positions:

```python
from pypdf import PdfReader
import io

reader = PdfReader(io.BytesIO(raw_bytes))
text = "\n".join(page.extract_text() or "" for page in reader.pages)
```

### Limitations to know

- Scanned PDFs (images, not text layers) → `extract_text()` returns `""`. Need OCR for those.
- Tables in PDFs often lose their column alignment. The LLM handles this gracefully
  because it understands natural language, not strict column positions.
- Password-protected PDFs → pypdf raises an exception. Handle it.

For Milestone 3 (if you add OCR), look at `pytesseract` or Azure Document Intelligence.

---

## 6. Non-Streaming vs Streaming LLM Calls

The existing SOP Q&A used **streaming** (`stream=True`) to show tokens as they arrive.
Invoice parsing needs **non-streaming** because:

- We need the **complete response** before we can `json.loads()` it
- Streaming a half-written JSON object is not parseable
- The user does not need to see the model "typing" — they want the result

```python
# Non-streaming — wait for the full response
response = await client.chat.completions.create(
    model=deployment,
    messages=messages,
    stream=False,
)
content = response.choices[0].message.content
```

The `complete()` method we added to `AsyncLLMClient` follows the same pattern as `stream()`
but returns a plain `dict` instead of an async generator. Both live on the same client object,
reusing the same Azure OpenAI connection.

---

## 7. React Editable Extracted Fields — Local State Pattern

After the AI extracts fields from an invoice, the user may want to correct mistakes.
The right pattern: **copy the API response into local React state** and render controlled inputs.

```jsx
function applyResult(data) {
  setFields({
    invoice_number: data.parsed_invoice.invoice_number ?? '',
    // ...
  })
}

// Controlled input — editing is purely local, no re-calls to the API
<input
  value={fields.invoice_number}
  onChange={e => setField('invoice_number', e.target.value)}
/>
```

This pattern is correct for a "review and correct" UX:
- The AI extracts a first draft
- The human reviews and corrects in-place
- A future "Save" button would POST the corrected `fields` state

It avoids the common mistake of re-calling the API on every keystroke.

---

## 8. Key Decisions Summary

| Decision | Why |
|----------|-----|
| Pydantic `model_json_schema()` in system prompt | Gives model the exact contract, not vague instructions |
| Retry with conversation history | Model can self-correct seeing its own failed output |
| Tolerance 1.0 on math checks | Real invoices have rounding; don't block legit documents |
| Warnings not exceptions | Humans decide — validation is advisory, not gatekeeping |
| Two endpoints (multipart + JSON) | HTTP fundamentals — can't mix file upload and JSON body |
| `complete()` not `stream()` for extraction | JSON must be complete before it can be parsed |
| Local React state for editable fields | Review-and-correct UX; no unnecessary API round-trips |

---

## What's Next (Milestone 3 Ideas)

- **Persistent storage** — save parsed invoices to a PostgreSQL table (`invoices`, `invoice_line_items`)
- **OCR pipeline** — handle scanned PDFs with pytesseract or Azure Document Intelligence
- **PO matching** — compare extracted `po_number` + line items against a PO database
- **Batch processing** — accept a zip of PDFs, parse them all, return a summary report
- **Export** — download the extracted data as CSV or push to an ERP via webhook
