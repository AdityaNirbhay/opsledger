# Checkpoint 2 — Milestone 1: Streaming SOP Q&A Console

**Date:** 2026-12-02

---

## What was built

Days 1–2 of Milestone 1: a fully streaming SOP Q&A console that connects a React frontend to a FastAPI backend powered by Claude. Users can ask procurement questions and receive streamed, grounded answers with live telemetry.

---

## New project structure

```
opsledger/
├── backend/
│   ├── app/
│   │   ├── config.py               ← pydantic-settings: API key, model, cost rates
│   │   ├── api/
│   │   │   └── routes_qa.py        ← POST /api/v1/qa/stream (thin route)
│   │   └── services/
│   │       ├── llm_client.py       ← async Anthropic client + retry + cost calc
│   │       └── sop_qa.py           ← SSE generator: loads SOPs, streams tokens
│   ├── data/
│   │   └── sops/
│   │       ├── 01_invoice_tolerance_sop.md
│   │       ├── 02_vendor_onboarding_policy.md
│   │       └── 03_po_matching_guidelines.md
│   ├── main.py                     ← updated to include qa_router
│   ├── requirements.txt            ← added: anthropic, pydantic-settings
│   └── .env                        ← added: ANTHROPIC_API_KEY, MODEL
│
└── frontend/
    └── src/
        ├── api/
        │   └── streamClient.js     ← fetch + ReadableStream SSE client
        ├── components/
        │   ├── CommandConsole.jsx  ← main UI: input, chips, status, stop
        │   ├── StreamOutput.jsx    ← renders streaming text
        │   └── TelemetryBar.jsx    ← shows TTFT, tokens, cost
        └── App.jsx                 ← updated to render CommandConsole
```

---

## Key concepts introduced

### Server-Sent Events (SSE)
SSE is a protocol where the server keeps an HTTP connection open and pushes data as a stream of events. Each event looks like:
```
event: token
data: {"text": "Per SOP-01..."}

```
The double newline (`\n\n`) marks the end of one event. The client reads these in order.

We use SSE instead of WebSockets because SSE is simpler (one-directional, over plain HTTP), and all we need is server → client streaming.

### Why `fetch` instead of `EventSource` for SSE
`EventSource` is the browser's built-in SSE client, but it only supports `GET` requests. Our endpoint needs `POST` (to send the query in the request body). So we use `fetch()` with `response.body.getReader()` to manually read the stream and parse SSE events.

### The streaming flow (end to end)
```
User types query
  → CommandConsole calls streamSOPAnswer()
    → fetch POST /api/v1/qa/stream
      → FastAPI route: StreamingResponse(stream_sop_answer())
        → sop_qa.py:
            1. Load 3 SOP markdown files from disk
            2. Build system prompt with all SOP content
            3. Call Anthropic API (streaming)
            4. Yield SSE events: status → token → token → … → telemetry → done
      → response body streams back to browser
    → streamClient.js reads chunks, splits on \n\n, dispatches callbacks
  → CommandConsole updates React state on each event
    → StreamOutput re-renders with new text
    → TelemetryBar appears once telemetry event arrives
```

### SSE event types

| Event | Data | When |
|---|---|---|
| `status` | `{ step: "Loading SOPs..." }` | Before each stage |
| `token` | `{ text: "..." }` | Each token from the LLM |
| `telemetry` | `{ ttft_ms, total_ms, input_tokens, output_tokens, cost_usd }` | After last token |
| `error` | `{ message: "..." }` | On any failure |
| `done` | `[DONE]` | Stream complete |

### Retry logic (exponential backoff)
Transient errors from the LLM API (rate limit `429`, server errors `500`/`503`) are retried automatically with delays of 1s, 2s, 4s. Client errors (bad request `400`) are never retried — they indicate a problem with our request that won't fix itself.

### Grounded prompting
The system prompt loads all 3 SOP files and instructs the model to answer **only** from that content. If a question isn't covered (e.g. "cryptocurrency payments"), the model explicitly says so. This prevents hallucination of policies that don't exist.

### Abort / Stop
An `AbortController` is passed as a `signal` to `fetch()`. When the user clicks Stop, `controller.abort()` is called, which cancels the fetch mid-stream. The backend also checks `await request.is_disconnected()` on each token loop iteration to stop LLM generation server-side.

---

## Configuration

Before running, set your Anthropic API key in `backend/.env`:
```
ANTHROPIC_API_KEY=sk-ant-...
MODEL=claude-3-5-haiku-20241022
```

Get a key at: https://console.anthropic.com

---

## How to run

**Backend:**
```powershell
cd backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload
```

**Frontend (new terminal):**
```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` → type a question or click a preset chip → watch it stream.

---

## Preset test queries and expected behaviour

| Query | Expected |
|---|---|
| "What is the invoice tolerance threshold for auto-approval?" | Answers with ≤2% rule from SOP-01 |
| "When does a billed quantity exceeding the PO quantity require an amendment?" | Explains rejection + PO amendment process from SOP-03 |
| "What is our policy on cryptocurrency payments?" | States topic is not covered in available SOPs |
