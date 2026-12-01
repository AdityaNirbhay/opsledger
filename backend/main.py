from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes_qa import router as qa_router

app = FastAPI(title="OpsLedger AI")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(qa_router)


@app.get("/api/hello")
def hello():
    return {"message": "Hello from FastAPI!"}
