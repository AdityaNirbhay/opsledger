from __future__ import annotations

from pydantic import BaseModel, Field, model_validator


class InvoiceLineItem(BaseModel):
    description: str
    quantity: float = Field(gt=0)
    unit_price: float = Field(ge=0)
    line_total: float = Field(ge=0)


class ParsedInvoice(BaseModel):
    invoice_number: str
    po_number: str | None = None
    vendor_name: str
    gstin: str | None = None
    currency: str = "INR"
    line_items: list[InvoiceLineItem] = Field(min_length=1)
    subtotal: float = Field(ge=0)
    tax_amount: float = Field(ge=0)
    total_amount: float = Field(ge=0)
    warnings: list[str] = []

    _TOLERANCE: float = 1.0

    @model_validator(mode="after")
    def check_math(self) -> ParsedInvoice:
        tol = self._TOLERANCE
        for i, item in enumerate(self.line_items):
            expected = round(item.quantity * item.unit_price, 2)
            if abs(expected - item.line_total) > tol:
                self.warnings.append(
                    f"Line {i + 1} ({item.description!r}): "
                    f"quantity×unit_price={expected} but line_total={item.line_total}"
                )
        computed_sub = round(sum(li.line_total for li in self.line_items), 2)
        if abs(computed_sub - self.subtotal) > tol:
            self.warnings.append(
                f"Sum of line totals ({computed_sub}) does not match subtotal ({self.subtotal})"
            )
        computed_total = round(self.subtotal + self.tax_amount, 2)
        if abs(computed_total - self.total_amount) > tol:
            self.warnings.append(
                f"subtotal+tax ({computed_total}) does not match total_amount ({self.total_amount})"
            )
        return self


class TelemetryInfo(BaseModel):
    latency_ms: float
    input_tokens: int
    output_tokens: int
    cost_usd: float


class InvoiceParseResponse(BaseModel):
    parsed_invoice: ParsedInvoice
    raw_text_preview: str
    attempts_used: int
    warnings: list[str]
    telemetry: TelemetryInfo
