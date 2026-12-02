from __future__ import annotations

import io

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.db.models import User
from app.schemas.invoice import InvoiceParseResponse
from app.services.invoice_parser import parse_invoice_document

router = APIRouter(tags=["invoices"])

_MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
_ALLOWED_EXTENSIONS = {".txt", ".csv", ".pdf"}


def _extension(filename: str) -> str:
    dot = filename.rfind(".")
    return filename[dot:].lower() if dot != -1 else ""


async def _extract_text(file: UploadFile) -> str:
    raw = await file.read()
    if len(raw) > _MAX_FILE_BYTES:
        raise HTTPException(413, "File exceeds the 5 MB limit")

    ext = _extension(file.filename or "")
    if ext not in _ALLOWED_EXTENSIONS:
        raise HTTPException(415, f"Unsupported file type '{ext}'. Use .txt, .csv, or .pdf")

    if ext == ".pdf":
        try:
            from pypdf import PdfReader  # type: ignore

            reader = PdfReader(io.BytesIO(raw))
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
        except ImportError:
            raise HTTPException(415, "PDF parsing unavailable — install pypdf")
    else:
        text = raw.decode("utf-8", errors="replace")

    return text


# ── Multipart endpoint (file upload + optional plain-text field) ──────────────

@router.post("/invoices/parse", response_model=InvoiceParseResponse)
async def parse_invoice_multipart(
    file: UploadFile | None = File(None),
    invoice_text: str | None = Form(None),
    current_user: User = Depends(get_current_user),
) -> InvoiceParseResponse:
    if file and file.filename:
        raw_text = await _extract_text(file)
        filename = file.filename
    elif invoice_text:
        raw_text = invoice_text
        filename = None
    else:
        raise HTTPException(400, "Provide a file upload or invoice_text form field")

    raw_text = raw_text.strip()
    if not raw_text:
        raise HTTPException(400, "Invoice text is empty")

    return await parse_invoice_document(raw_text, filename)


# ── JSON endpoint (for programmatic/REST clients) ─────────────────────────────

class InvoiceTextRequest(BaseModel):
    invoice_text: str


@router.post("/invoices/parse/text", response_model=InvoiceParseResponse)
async def parse_invoice_json(
    body: InvoiceTextRequest,
    current_user: User = Depends(get_current_user),
) -> InvoiceParseResponse:
    raw_text = body.invoice_text.strip()
    if not raw_text:
        raise HTTPException(400, "invoice_text is empty")
    if len(raw_text.encode()) > _MAX_FILE_BYTES:
        raise HTTPException(413, "invoice_text exceeds the 5 MB limit")
    return await parse_invoice_document(raw_text)
