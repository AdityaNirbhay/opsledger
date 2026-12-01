# AI Engineering Foundations — What We Built and Why It Matters

**Project:** OpsLedger AI
**Author:** Aditya Nirbhay
**Started:** 2026-12-02

---

## Preface

This document captures the AI engineering knowledge built while developing OpsLedger AI.
It is not a tutorial — it is a record of *why* each decision was made, *what* each concept
actually means in practice, and *how* it connects to the broader skill set of an AI Engineer.

Read this when you revisit the code. Every section answers the question:
**"Why does a good AI Engineer need to know this?"**

---

## 1. The LLM API — It's Just an HTTP Call

The first mental model shift for an AI Engineer: **a language model is a function**.

```
Input:  (system prompt + user message + conversation history)
Output: (tokens, one at a time)
```

When we call Azure OpenAI in `llm_client.py`, we are making an HTTP POST request
to a hosted model. The model reads all the text we send it, predicts the next token,
then the next, then the next — until it decides to stop.

```python
await self.client.chat.completions.create(
    model=settings.azure_openai_deployment,
    messages=[
        {"role": "system", "content": system_prompt},
        {"role": "user",   "content": query},
    ],
    stream=True,
)
```

**Why this matters:**
Most developers treat the LLM as a black box. Good AI Engineers understand it as a
**stateless text-completion function**. It has no memory between calls. It doesn't
"think" — it predicts. This shapes every architectural decision you make.

---

## 2. Streaming — Why We Don't Wait for the Full Response

A large language model generates text one token at a time. Without streaming,
the user waits for the entire response before seeing anything — which could be
5–30 seconds for a detailed answer.

We used `stream=True` and `stream_options={"include_usage": True}`:

```python
async for chunk in stream:
    text = chunk.choices[0].delta.content
    if text:
        yield _sse("token", {"text": text})
```

Each chunk arrives as the model generates it. We immediately forward it to the
frontend via Server-Sent Events (SSE). The user starts reading before the model
has even finished writing.

**Why this matters:**
Streaming is the difference between a tool that feels alive and one that feels broken.
In production AI products (ChatGPT, Claude, Copilot), every response streams.
An AI Engineer must know how to build end-to-end streaming pipelines:
server generates → SSE pushes → browser reads → React renders.

**Key metric: TTFT (Time to First Token)**
TTFT is the delay from when the user submits a query to when the first token appears.
We track it in `sop_qa.py`:

```python
if ttft_ms is None:
    ttft_ms = time.monotonic() * 1000 - start_ms
```

TTFT is the most important latency metric in AI UX. Users tolerate slow generation
if the first word appears quickly. A 200ms TTFT feels responsive even if the full
response takes 10 seconds.

---

## 3. Server-Sent Events (SSE) — The Protocol Behind Streaming

SSE is how the backend pushes streaming data to the browser over a single HTTP connection.

**Format of one SSE event:**
```
event: token
data: {"text": "Per"}

```
(The blank line after `data:` is the event boundary.)

**Why not WebSockets?**
WebSockets are bidirectional. SSE is one-way (server → client), which is exactly
what LLM streaming needs. SSE is simpler, works over HTTP/1.1, and reconnects
automatically. For AI streaming, it's the right tool.

**Why not `EventSource` on the frontend?**
The browser's built-in `EventSource` only supports GET requests. Our endpoint
needs POST (to send the query in the body). So we implemented the SSE client
manually using `fetch` + `ReadableStream` in `streamClient.js`:

```js
const reader = response.body.getReader()
buffer += decoder.decode(value, { stream: true })
const events = buffer.split('\n\n')  // split on event boundary
```

**Why this matters:**
Every real-time AI feature — live code generation, document editing, chat — relies
on this pattern. Understanding how to implement it from scratch (not just use a
library) means you can debug it, optimize it, and adapt it to any framework.

---

## 4. Grounded Prompting — Controlling What the Model Knows

The most dangerous thing an LLM can do is **confidently make something up**.
This is called hallucination.

We solve it with grounded prompting: we load the actual SOP documents into the
system prompt and explicitly instruct the model to only use that content.

```python
def _build_system_prompt(sop_content: str) -> str:
    return f"""You are OpsLedger AI.
Your ONLY knowledge source is the SOPs provided below.
If the answer is not in the SOPs, say: "This topic is not covered."
...
{sop_content}"""
```

**Test:** The preset "What is our policy on cryptocurrency payments?" deliberately
asks something not in the SOPs. A properly grounded model responds:
*"This topic is not covered in the available SOPs."*
An ungrounded model would invent a policy.

**Why this matters:**
In enterprise AI (legal, finance, healthcare, procurement), hallucination is
not an inconvenience — it's a liability. Grounded prompting is the fundamental
technique for making LLMs reliable in business contexts.

The pattern here — **load documents → inject into system prompt → instruct to
answer only from them** — is the simplest form of **RAG (Retrieval-Augmented
Generation)**. We load all 3 SOPs every time. At scale, you'd retrieve only the
relevant ones. But the principle is identical.

---

## 5. Retry Logic with Exponential Backoff — Building Resilient AI Systems

LLM APIs fail. Rate limits (`429`), server errors (`500`, `503`) happen regularly
at scale. A naive integration that crashes on the first failure is not production-ready.

We implemented exponential backoff in `sop_qa.py`:

```python
delays = [1, 2, 4]  # wait 1s, then 2s, then 4s before each retry

for attempt in range(len(delays) + 1):
    if attempt > 0:
        await asyncio.sleep(delays[attempt - 1])
    try:
        # attempt the LLM call
        ...
    except RateLimitError:
        continue  # retry
    except BadRequestError:
        return    # never retry — our request is wrong
```

**Retryable errors** (transient — may succeed if you wait):
- `429` Rate limit exceeded
- `500` Internal server error
- `503` Service unavailable

**Non-retryable errors** (our fault — retrying won't help):
- `400` Bad request (invalid parameters, unsupported options)

**Real example from this project:** We discovered `gpt-5.4-mini` requires
`max_completion_tokens` instead of `max_tokens`. Retrying a `400` would have
looped forever. Raising it immediately gave us the information to fix it.

**Why this matters:**
AI APIs are probabilistically reliable, not deterministically reliable.
An AI Engineer designs for failure. Every production AI system needs retry logic,
circuit breakers, and fallback paths.

---

## 6. Token Economics — Cost Is a First-Class Concern

LLMs are billed per token. 1 token ≈ 0.75 words. We track cost on every request:

```python
def calculate_cost(self, input_tokens: int, output_tokens: int) -> float:
    return (
        input_tokens  * settings.input_cost_per_1m +
        output_tokens * settings.output_cost_per_1m
    ) / 1_000_000
```

We surface this in the telemetry bar: `Cost: $0.00042`

**What "input tokens" means here:**
Every call to the LLM sends the full system prompt (all 3 SOP documents) + the
user's question. The SOP content alone is ~2,400 tokens. That's why `input_tokens`
is always large (~2,470) even for a short question.

This is the core tradeoff of grounded prompting:
- **More context in the prompt** → more accurate, grounded answers
- **More tokens per request** → higher cost per query

At scale, this becomes a real engineering problem. If you have 1,000 users asking
10 questions/day, 2,470 input tokens/query at $0.80/1M tokens = **~$20/day just
in input tokens**. This is why large-scale RAG systems retrieve only relevant
document chunks instead of sending everything.

**Why this matters:**
An AI Engineer who ignores cost will ship features that bankrupt the product.
Cost awareness is a professional skill, not an afterthought.

---

## 7. Structured LLM Output — SSE Event Types

We didn't just stream raw text. We defined a typed event protocol:

| Event | Payload | Purpose |
|---|---|---|
| `status` | `{ step: "Loading SOPs..." }` | UI progress feedback |
| `token` | `{ text: "Per SOP-01..." }` | Live text generation |
| `telemetry` | `{ ttft_ms, total_ms, input_tokens, output_tokens, cost_usd }` | Observability |
| `error` | `{ message: "..." }` | Structured failure reporting |
| `done` | `[DONE]` | Signals end of stream |

This is a contract between backend and frontend. The frontend doesn't parse raw
text — it reacts to typed events. This is the beginning of thinking about LLM
integrations as **APIs**, not magic text boxes.

**Why this matters:**
Production AI systems need observability. You can't improve what you can't measure.
Telemetry events give you: latency data, token usage, cost per query, error rates.
These feed into dashboards, alerting, and product decisions.

---

## 8. Async Programming — Why AI Engineering Requires It

Every LLM call is I/O-bound: you send a request and wait for the network.
If you block during that wait, your server can only handle one request at a time.

Python's `async`/`await` lets the server do other work while waiting:

```python
async def stream_sop_answer(query: str, request: Request):
    # While this user's tokens stream, other users' requests are handled
    async for chunk in stream:
        yield _sse("token", {"text": chunk})
```

FastAPI is fully async. Our generator is async. The LLM client is async.
Everything yields control back to the event loop while waiting for network I/O.

**Why this matters:**
An AI backend that blocks on LLM calls scales to exactly 1 concurrent user.
Async is not optional in AI engineering — it's the foundation of building
systems that can serve real traffic.

---

## 9. The Abort Pattern — Respecting the User's Intent

When the user clicks Stop, two things need to happen:

1. **Frontend:** Cancel the network request (stop receiving data)
2. **Backend:** Stop generating (stop paying for tokens)

We handle both:

**Frontend** — `AbortController`:
```js
const controller = new AbortController()
fetch('/api/v1/qa/stream', { signal: controller.signal })
// user clicks Stop:
controller.abort()  // cancels the fetch immediately
```

**Backend** — disconnect detection:
```python
async for chunk in stream:
    if await request.is_disconnected():
        return  # stop generating, stop billing
```

**Why this matters:**
Without abort support, every request runs to completion even if the user gave up.
At $0.004/request, 1,000 abandoned requests/day = $4 wasted daily. At scale,
the economics matter. More importantly, it teaches a key principle:
**AI systems must be interruptible by design.**

---

## 10. What Makes a Good AI Engineer

Based on everything built in this project, here is an honest summary:

**Technical skills that matter most:**

1. **Understanding the token model** — know what goes into a prompt, how cost
   is calculated, how context windows work, and why they matter architecturally.

2. **Building reliable integrations** — LLM APIs are flaky. Retry logic, timeouts,
   error classification, and fallbacks are non-negotiable.

3. **Streaming end to end** — understand SSE, ReadableStream, async generators,
   and how to build a smooth user experience from a token-by-token API.

4. **Prompt engineering as code** — the system prompt is not documentation.
   It is production code. It determines quality, safety, and reliability.
   Version it, test it, iterate on it.

5. **Observability** — TTFT, total latency, token counts, cost per query.
   You cannot improve a system you cannot measure.

6. **Knowing when NOT to use an LLM** — deterministic code is cheaper, faster,
   and more reliable for structured tasks. Use LLMs where language understanding
   adds value that rules cannot replicate.

**The mindset shift:**

A software engineer asks: *"Does it work?"*
An AI engineer asks: *"Does it work reliably, at acceptable cost, with measurable
quality, in a way users trust?"*

The gap between a demo and a production AI system is almost entirely in that
second question. This project is a small but honest step toward answering it.

---

## What to Learn Next

Based on the foundation here, the natural progression is:

| Topic | Why |
|---|---|
| **RAG (Retrieval-Augmented Generation)** | Scale grounded prompting beyond what fits in one prompt |
| **Vector databases** (pgvector, Pinecone) | Store and search document embeddings for retrieval |
| **Embeddings** | Understand how semantic search works under the hood |
| **LLM evaluation** | Measure whether answers are actually correct, not just fluent |
| **Prompt versioning** | Treat prompts like code — test them, version them, A/B test them |
| **Function calling / Tool use** | Let the LLM trigger actions, not just generate text |
| **Agents** | Build systems where the LLM decides what to do next |
| **Cost optimization** | Caching, prompt compression, model routing |

---

*"The best AI engineers are software engineers who deeply understand LLMs —
not AI researchers who learned to code."*
