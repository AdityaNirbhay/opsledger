# Checkpoint 1 — Project Scaffold

**Date:** 2026-12-02

## What was set up

Initial project structure for OpsLedger with a FastAPI backend and React (Vite) frontend.

## Backend (`backend/`)

- `main.py` — FastAPI app with CORS middleware and one endpoint: `GET /api/hello`
- `requirements.txt` — dependencies: `fastapi`, `uvicorn[standard]`
- `.env` — placeholder env file (`PORT=8000`)
- `venv/` — Python virtual environment with all dependencies installed

## Frontend (`frontend/`)

- Vite + React scaffold
- `vite.config.js` — proxies `/api` requests to `http://localhost:8000`
- `src/App.jsx` — button that pings the backend and displays the response
- `node_modules/` — npm dependencies installed

## How to run

**Backend:**
```bash
cd backend
.\venv\Scripts\Activate.ps1   # Windows
uvicorn main:app --reload
```

**Frontend:**
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`, click **Ping Backend** → should display `Hello from FastAPI!`
