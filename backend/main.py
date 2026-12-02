from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_qa import router as qa_router
from app.api.routes_auth import router as auth_router
from app.api.routes_invoices import router as invoices_router
from app.db.database import Base, engine
from app.db import models  # noqa: F401 — registers models with Base

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="OpsLedger AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(qa_router)
app.include_router(auth_router)
app.include_router(invoices_router, prefix="/api/v1")


@app.get("/api/hello")
def hello():
    return {"message": "Hello from FastAPI!"}
