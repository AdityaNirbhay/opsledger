# Checkpoint 1 — Project Scaffold

**Date:** 2026-12-02

---

## What is this project?

**OpsLedger** is a web application with two separate parts:

- A **backend** — the server, written in Python using FastAPI. It holds the logic, talks to databases, handles business rules, and exposes data through API endpoints.
- A **frontend** — the user interface, built with React. It runs in the browser and talks to the backend to get or send data.

This is the standard way modern web apps are built. The two parts are completely separate codebases — they just communicate over HTTP (the same protocol your browser uses to load websites).

---

## Why FastAPI for the backend?

FastAPI is a Python web framework. When someone visits a URL like `/api/hello`, FastAPI decides what code to run and what to send back. We chose it because:

- It's beginner-friendly — you write plain Python functions
- It's fast and production-ready
- It auto-generates interactive API docs at `http://localhost:8000/docs` (free, no extra work)

---

## Why React + Vite for the frontend?

React is a JavaScript library for building UIs. Instead of writing raw HTML, you write components — reusable pieces of UI (a button, a form, a card) that React assembles into a page.

Vite is the build tool that runs React in development. It starts a local server, watches your files for changes, and hot-reloads the browser instantly when you save. We used Vite instead of the older Create React App (CRA) because CRA is deprecated and no longer maintained.

---

## The folder structure and what each file does

```
opsledger/
├── .gitignore              ← tells git which files to never commit
├── docs/
│   └── checkpoint_1.md     ← this file
│
├── backend/
│   ├── main.py             ← the entire backend app lives here
│   ├── requirements.txt    ← list of Python packages needed
│   ├── .env                ← environment variables (secrets, config)
│   └── venv/               ← isolated Python environment (not committed)
│
└── frontend/
    ├── index.html          ← the single HTML page React mounts into
    ├── package.json        ← list of JS packages and scripts
    ├── package-lock.json   ← exact versions locked (auto-generated)
    ├── vite.config.js      ← Vite configuration (proxy setup lives here)
    └── src/
        ├── main.jsx        ← entry point: mounts the React app into index.html
        └── App.jsx         ← the actual UI component
```

### `backend/main.py` — the backend in full

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/api/hello")
def hello():
    return {"message": "Hello from FastAPI!"}
```

**What this does line by line:**
- `app = FastAPI()` — creates the app instance. Everything hangs off this.
- `CORSMiddleware` — browsers block requests between different origins (ports count as different origins). Our frontend runs on port 5173, backend on 8000. CORS middleware tells the browser "yes, the frontend is allowed to call me." Without this, the browser would refuse the request silently.
- `@app.get("/api/hello")` — registers a route. When someone sends a GET request to `/api/hello`, run the `hello()` function below it.
- `return {"message": "..."}` — FastAPI automatically converts this Python dict to JSON and sends it back.

### `backend/requirements.txt`

```
fastapi
uvicorn[standard]
```

- `fastapi` — the web framework
- `uvicorn` — the server that actually runs FastAPI. FastAPI defines the app; uvicorn serves it. Think of FastAPI as the engine and uvicorn as the wheels.

### `backend/venv/` — the virtual environment

Python projects use a virtual environment to keep their dependencies isolated. Without it, every project on your machine shares the same Python packages, which causes version conflicts. `venv` creates a self-contained folder with its own Python and packages — only for this project.

It was created with:
```powershell
python -m venv venv
```

And dependencies were installed into it with:
```powershell
.\venv\Scripts\pip.exe install -r requirements.txt
```

**The `venv/` folder is never committed to git** (it's in `.gitignore`) because it's large, OS-specific, and can always be recreated from `requirements.txt`.

### `frontend/vite.config.js` — the proxy

```js
server: {
  proxy: {
    '/api': 'http://localhost:8000',
  },
}
```

This is the key piece that connects frontend to backend in development. When the React app calls `/api/hello`, Vite intercepts it and forwards it to `http://localhost:8000/api/hello`. The browser never directly talks to port 8000 — Vite acts as the middleman. This avoids CORS issues during development.

### `frontend/src/App.jsx` — the UI

```jsx
async function fetchHello() {
  const res = await fetch('/api/hello')
  const data = await res.json()
  setMessage(data.message)
}
```

`fetch('/api/hello')` is a browser API that makes an HTTP request. The `/api/hello` path hits the Vite proxy, which forwards it to FastAPI. The response comes back as JSON, we extract the `message` field, and store it in React state — which triggers a re-render and displays it on screen.

---

## What actually happened during setup

1. **Created the folders** — `backend/`, `frontend/`, `docs/` manually.
2. **Wrote the backend files** — `main.py`, `requirements.txt`, `.env` by hand.
3. **Created a Python venv** inside `backend/` and installed dependencies into it.
4. **Wrote the frontend files** — `index.html`, `package.json`, `vite.config.js`, `src/main.jsx`, `src/App.jsx` by hand (instead of using `npm create vite` scaffolding, to keep things minimal).
5. **Ran `npm install`** inside `frontend/` — this read `package.json` and downloaded all JS packages into `node_modules/`.
6. **Initialized a git repo** with `git init`, added a `.gitignore` to exclude `venv/` and `node_modules/`, then committed everything.
7. **Connected to GitHub** using the GitHub CLI (`gh auth login`) and pushed.

---

## How to run from scratch (after cloning)

If someone clones this repo fresh, here's how to get it running:

**Backend:**
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload
```

**Frontend (new terminal):**
```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`, click **Ping Backend** → you should see `Hello from FastAPI!`

Also visit `http://localhost:8000/docs` to see the auto-generated API documentation FastAPI provides for free.

---

## Key concepts introduced in this checkpoint

| Concept | What it is |
|---|---|
| FastAPI | Python web framework for building APIs |
| Uvicorn | ASGI server that runs FastAPI |
| CORS | Browser security policy; middleware allows cross-origin requests |
| Virtual environment (venv) | Isolated Python dependency container per project |
| React | JS library for building component-based UIs |
| Vite | Dev server and build tool for React |
| Proxy | Vite forwards `/api` calls to FastAPI so the browser doesn't cross origins |
| `requirements.txt` | Python equivalent of `package.json` — lists dependencies |
| `.gitignore` | Tells git which files/folders to never track |
