/**
 * parseInvoice — POST to /api/v1/invoices/parse using multipart form data.
 * Accepts either a File object or a plain-text string (or both).
 * Returns the parsed InvoiceParseResponse JSON on success.
 * Throws an Error with a human-readable message on failure.
 */
export async function parseInvoice({ file, invoiceText, token }) {
  const form = new FormData()
  if (file) form.append('file', file)
  if (invoiceText) form.append('invoice_text', invoiceText)

  const res = await fetch('/api/v1/invoices/parse', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `HTTP ${res.status}`)
  }

  return res.json()
}
