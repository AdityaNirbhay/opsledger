import { useRef, useState } from 'react'
import { parseInvoice } from '../api/invoiceClient'
import { T } from '../theme'

// ── Sample invoice presets ────────────────────────────────────────────────────

const PRESETS = [
  {
    label: 'Valid Invoice',
    text: `INVOICE
Invoice Number: INV-2024-001
Date: 2024-01-15
PO Number: PO-2024-055

Vendor: Acme Supplies Pvt Ltd
GSTIN: 27AABCU9603R1ZX

Line Items:
1. Widget A       Qty: 10    Unit Price: 500.00    Total: 5000.00
2. Widget B       Qty: 5     Unit Price: 200.00    Total: 1000.00

Subtotal: 6000.00
GST (18%): 1080.00
Total Amount: 7080.00
Currency: INR`,
  },
  {
    label: 'Math Mismatch',
    text: `INVOICE
Invoice Number: INV-2024-002
Date: 2024-02-10
PO Number: PO-2024-056

Vendor: Beta Components Ltd
GSTIN: 29AABCU9603R1ZY

Line Items:
1. Bolt Set M8    Qty: 20    Unit Price: 50.00    Total: 1000.00

Subtotal: 1000.00
GST (18%): 180.00
Total Amount: 1280.00
Currency: INR`,
  },
  {
    label: 'Incomplete Fields',
    text: `INVOICE
Invoice Number: INV-2024-003
Date: 2024-03-20

Vendor: Gamma Traders

Line Items:
1. Consulting Service    Qty: 1    Unit Price: 15000.00    Total: 15000.00

Subtotal: 15000.00
GST (18%): 2700.00
Total Amount: 17700.00
Currency: INR`,
  },
]

// ── Shared style helpers ──────────────────────────────────────────────────────

const inputStyle = {
  background: T.bg,
  border: `1px solid ${T.border}`,
  borderRadius: '5px',
  color: T.text,
  fontSize: '0.82rem',
  padding: '0.3rem 0.5rem',
  width: '100%',
  boxSizing: 'border-box',
  outline: 'none',
}

const labelStyle = {
  display: 'block',
  fontSize: '0.72rem',
  color: T.textMuted,
  marginBottom: '0.25rem',
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
}

const sectionStyle = {
  marginBottom: '1.25rem',
}

// ── Main component ────────────────────────────────────────────────────────────

export default function DocumentWorkbench({ token }) {
  // Input state
  const [invoiceText, setInvoiceText] = useState('')
  const [selectedFile, setSelectedFile] = useState(null)
  const fileInputRef = useRef(null)

  // Status
  const [status, setStatus] = useState('idle') // idle | loading | done | error
  const [errorMsg, setErrorMsg] = useState('')

  // Result state (editable locally after parse)
  const [result, setResult] = useState(null)
  const [fields, setFields] = useState(null)   // { invoice_number, po_number, vendor_name, gstin, currency, subtotal, tax_amount, total_amount }
  const [lineItems, setLineItems] = useState([])

  function handleFileChange(e) {
    const f = e.target.files?.[0] ?? null
    setSelectedFile(f)
    if (f) setInvoiceText('')
  }

  function handlePreset(text) {
    setInvoiceText(text)
    setSelectedFile(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function applyResult(data) {
    const inv = data.parsed_invoice
    setResult(data)
    setFields({
      invoice_number: inv.invoice_number ?? '',
      po_number: inv.po_number ?? '',
      vendor_name: inv.vendor_name ?? '',
      gstin: inv.gstin ?? '',
      currency: inv.currency ?? 'INR',
      subtotal: String(inv.subtotal ?? ''),
      tax_amount: String(inv.tax_amount ?? ''),
      total_amount: String(inv.total_amount ?? ''),
    })
    setLineItems(
      (inv.line_items ?? []).map((li, i) => ({ ...li, _key: i }))
    )
  }

  async function handleParse() {
    if (!selectedFile && !invoiceText.trim()) {
      setErrorMsg('Paste invoice text or pick a file first.')
      setStatus('error')
      return
    }
    setStatus('loading')
    setErrorMsg('')
    setResult(null)
    try {
      const data = await parseInvoice({
        file: selectedFile || null,
        invoiceText: selectedFile ? null : invoiceText,
        token,
      })
      applyResult(data)
      setStatus('done')
    } catch (err) {
      setErrorMsg(err.message)
      setStatus('error')
    }
  }

  function setField(key, value) {
    setFields(f => ({ ...f, [key]: value }))
  }

  function setLineItemField(idx, key, value) {
    setLineItems(items =>
      items.map((it, i) => (i === idx ? { ...it, [key]: value } : it))
    )
  }

  // ── Render ──────────────────────────────────────────────────────────────────

  const isLoading = status === 'loading'

  return (
    <div style={{
      display: 'flex',
      flex: 1,
      overflow: 'hidden',
      height: '100%',
      gap: 0,
    }}>
      {/* ── Left pane: input ──────────────────────────────────────────────── */}
      <div style={{
        width: '420px',
        flexShrink: 0,
        borderRight: `1px solid ${T.border}`,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '1.25rem 1.25rem 0',
          borderBottom: `1px solid ${T.border}`,
          paddingBottom: '0.75rem',
        }}>
          <div style={{ fontSize: '0.88rem', fontWeight: 600, color: T.text, marginBottom: '0.2rem' }}>
            Invoice Input
          </div>
          <div style={{ fontSize: '0.76rem', color: T.textMuted }}>
            Upload a file or paste raw text
          </div>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
          {/* File upload */}
          <div style={sectionStyle}>
            <label style={labelStyle}>File upload (.txt, .csv, .pdf)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.csv,.pdf"
              onChange={handleFileChange}
              style={{ ...inputStyle, padding: '0.4rem 0.5rem', cursor: 'pointer' }}
            />
            {selectedFile && (
              <div style={{ fontSize: '0.74rem', color: T.textSecondary, marginTop: '0.3rem' }}>
                Selected: {selectedFile.name}
              </div>
            )}
          </div>

          {/* Divider */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
            <div style={{ flex: 1, height: '1px', background: T.border }} />
            <span style={{ fontSize: '0.72rem', color: T.textMuted }}>or</span>
            <div style={{ flex: 1, height: '1px', background: T.border }} />
          </div>

          {/* Raw text */}
          <div style={sectionStyle}>
            <label style={labelStyle}>Raw invoice text</label>
            <textarea
              value={invoiceText}
              onChange={e => { setInvoiceText(e.target.value); setSelectedFile(null) }}
              placeholder="Paste invoice text here…"
              rows={10}
              style={{
                ...inputStyle,
                resize: 'vertical',
                fontFamily: 'monospace',
                fontSize: '0.78rem',
                lineHeight: 1.5,
              }}
            />
          </div>

          {/* Presets */}
          <div style={sectionStyle}>
            <label style={labelStyle}>Sample presets</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  onClick={() => handlePreset(p.text)}
                  style={{
                    background: T.surface,
                    border: `1px solid ${T.border}`,
                    borderRadius: '6px',
                    color: T.textSecondary,
                    fontSize: '0.78rem',
                    padding: '0.45rem 0.75rem',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Parse button */}
          <button
            onClick={handleParse}
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '0.6rem',
              borderRadius: '7px',
              border: 'none',
              background: isLoading ? T.textMuted : T.accent,
              color: '#fff',
              fontWeight: 600,
              fontSize: '0.85rem',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              marginBottom: '0.75rem',
            }}
          >
            {isLoading ? 'Parsing…' : 'Parse Invoice'}
          </button>

          {/* Status indicator */}
          {status === 'error' && (
            <div style={{
              background: `${T.error}18`,
              border: `1px solid ${T.error}`,
              borderRadius: '6px',
              color: T.error,
              fontSize: '0.78rem',
              padding: '0.5rem 0.75rem',
            }}>
              {errorMsg}
            </div>
          )}
          {status === 'done' && (
            <div style={{
              background: `${T.success}18`,
              border: `1px solid ${T.success}`,
              borderRadius: '6px',
              color: T.success,
              fontSize: '0.78rem',
              padding: '0.5rem 0.75rem',
            }}>
              Parsed successfully — {result?.attempts_used} attempt{result?.attempts_used !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>

      {/* ── Right pane: results ───────────────────────────────────────────── */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {!result ? (
          <div style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: T.textMuted,
            fontSize: '0.84rem',
          }}>
            Extracted fields will appear here after parsing
          </div>
        ) : (
          <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
            {/* Header fields */}
            <div style={sectionStyle}>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: T.text, marginBottom: '0.75rem' }}>
                Header Fields
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                {[
                  ['Invoice Number', 'invoice_number'],
                  ['PO Number', 'po_number'],
                  ['Vendor Name', 'vendor_name'],
                  ['GSTIN', 'gstin'],
                  ['Currency', 'currency'],
                ].map(([label, key]) => (
                  <div key={key}>
                    <label style={labelStyle}>{label}</label>
                    <input
                      value={fields[key]}
                      onChange={e => setField(key, e.target.value)}
                      style={inputStyle}
                      placeholder="—"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Line items */}
            <div style={sectionStyle}>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: T.text, marginBottom: '0.75rem' }}>
                Line Items
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                      {['Description', 'Qty', 'Unit Price', 'Line Total'].map(h => (
                        <th key={h} style={{ padding: '0.4rem 0.5rem', color: T.textMuted, fontWeight: 500, textAlign: 'left' }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, idx) => (
                      <tr key={item._key} style={{ borderBottom: `1px solid ${T.border}22` }}>
                        {[
                          ['description', 'text', ''],
                          ['quantity', 'number', '0'],
                          ['unit_price', 'number', '0'],
                          ['line_total', 'number', '0'],
                        ].map(([field, type, placeholder]) => (
                          <td key={field} style={{ padding: '0.3rem 0.5rem' }}>
                            <input
                              type={type}
                              value={item[field]}
                              onChange={e => setLineItemField(idx, field, e.target.value)}
                              placeholder={placeholder}
                              style={{ ...inputStyle, minWidth: field === 'description' ? '160px' : '80px' }}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totals */}
            <div style={sectionStyle}>
              <div style={{ fontSize: '0.88rem', fontWeight: 600, color: T.text, marginBottom: '0.75rem' }}>
                Totals
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                {[['Subtotal', 'subtotal'], ['Tax Amount', 'tax_amount'], ['Total Amount', 'total_amount']].map(([label, key]) => (
                  <div key={key}>
                    <label style={labelStyle}>{label}</label>
                    <input
                      type="number"
                      value={fields[key]}
                      onChange={e => setField(key, e.target.value)}
                      style={inputStyle}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Warnings */}
            {result.warnings?.length > 0 && (
              <div style={{
                ...sectionStyle,
                background: `${T.warning}12`,
                border: `1px solid ${T.warning}`,
                borderRadius: '7px',
                padding: '0.75rem 1rem',
              }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: T.warning, marginBottom: '0.4rem' }}>
                  Validation Warnings ({result.warnings.length})
                </div>
                {result.warnings.map((w, i) => (
                  <div key={i} style={{ fontSize: '0.76rem', color: T.warning, marginBottom: '0.2rem' }}>
                    · {w}
                  </div>
                ))}
              </div>
            )}

            {/* Telemetry */}
            {result.telemetry && (
              <div style={{
                display: 'flex',
                gap: '1.25rem',
                flexWrap: 'wrap',
                padding: '0.6rem 0.9rem',
                background: T.surface,
                border: `1px solid ${T.border}`,
                borderRadius: '7px',
                fontSize: '0.74rem',
                color: T.textSecondary,
              }}>
                <span>Attempts: <strong style={{ color: T.text }}>{result.attempts_used}</strong></span>
                <span>Latency: <strong style={{ color: T.text }}>{result.telemetry.latency_ms.toFixed(0)} ms</strong></span>
                <span>Tokens in: <strong style={{ color: T.text }}>{result.telemetry.input_tokens}</strong></span>
                <span>Tokens out: <strong style={{ color: T.text }}>{result.telemetry.output_tokens}</strong></span>
                <span>Cost: <strong style={{ color: T.text }}>${result.telemetry.cost_usd.toFixed(6)}</strong></span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
