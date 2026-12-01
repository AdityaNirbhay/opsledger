from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from app.services.sop_qa import stream_sop_answer

router = APIRouter(prefix="/api/v1")


class QARequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=2000)


@router.post("/qa/stream")
async def qa_stream(body: QARequest, request: Request):
    return StreamingResponse(
        stream_sop_answer(body.query, request),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
