import { useState, useRef } from 'react'
import { streamSOPAnswer } from '../api/streamClient'
import StreamOutput from './StreamOutput'
import TelemetryBar from './TelemetryBar'

const PRESETS = [
  "What is the invoice tolerance threshold for auto-approval?",
  "When does a billed quantity exceeding the PO quantity require an amendment?",
  "What is our policy on cryptocurrency payments?",
]

const STATUS_COLORS = {
  Idle: '#6c757d',
  'Loading SOPs...': '#0d6efd',
  'Connecting to AI...': '#0d6efd',
  'Streaming...': '#198754',
  Completed: '#198754',
  Aborted: '#fd7e14',
  Error: '#dc3545',
}

export default function CommandConsole() {
  const [query, setQuery] = useState('')
  const [statusText, setStatusText] = useState('Idle')
  const [outputText, setOutputText] = useState('')
  const [telemetry, setTelemetry] = useState(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const abortRef = useRef(null)

  async function handleSubmit() {
    if (!query.trim() || isStreaming) return

    setOutputText('')
    setTelemetry(null)
    setIsStreaming(true)
    setStatusText('Loading SOPs...')

    const controller = new AbortController()
    abortRef.current = controller

    try {
      await streamSOPAnswer({
        query,
        signal: controller.signal,
        onStatus: ({ step }) => setStatusText(step),
        onToken: ({ text }) => setOutputText((prev) => prev + text),
        onTelemetry: (data) => setTelemetry(data),
        onError: ({ message }) => {
          setStatusText('Error')
          setOutputText((prev) => prev + `\n\n[Error: ${message}]`)
        },
        onDone: () => setStatusText('Completed'),
      })
    } catch (err) {
      if (err.name === 'AbortError') {
        setStatusText('Aborted')
      } else {
        setStatusText('Error')
        setOutputText((prev) => prev + `\n\n[Error: ${err.message}]`)
      }
    } finally {
      setIsStreaming(false)
    }
  }

  function handleStop() {
    abortRef.current?.abort()
  }

  const statusColor = STATUS_COLORS[statusText] ?? '#6c757d'

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: '860px', margin: '0 auto' }}>
      <h2 style={{ marginTop: 0, marginBottom: '0.25rem' }}>SOP Q&A Console</h2>
      <p style={{ color: '#6c757d', marginTop: 0, marginBottom: '1.25rem', fontSize: '0.9rem' }}>
        Ask a procurement or operations question. Answers are grounded strictly in loaded SOPs.
      </p>

      {/* Preset chips */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {PRESETS.map((p) => (
          <button
            key={p}
            onClick={() => setQuery(p)}
            style={{
              cursor: 'pointer',
              padding: '0.3rem 0.8rem',
              borderRadius: '999px',
              border: '1px solid #ced4da',
              background: '#fff',
              fontSize: '0.8rem',
              color: '#495057',
              whiteSpace: 'nowrap',
              maxWidth: '280px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
            title={p}
          >
            {p.length > 48 ? p.slice(0, 48) + '…' : p}
          </button>
        ))}
      </div>

      {/* Input row */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="e.g. What variance threshold triggers Operations Manager approval?"
          style={{
            flex: 1,
            padding: '0.6rem 0.8rem',
            fontSize: '0.95rem',
            border: '1px solid #ced4da',
            borderRadius: '4px',
            outline: 'none',
          }}
        />
        <button
          onClick={handleSubmit}
          disabled={!query.trim() || isStreaming}
          style={{
            padding: '0.6rem 1.25rem',
            background: isStreaming ? '#adb5bd' : '#0d6efd',
            color: '#fff',
            border: 'none',
            borderRadius: '4px',
            cursor: isStreaming ? 'not-allowed' : 'pointer',
            fontWeight: 500,
          }}
        >
          Ask
        </button>
        {isStreaming && (
          <button
            onClick={handleStop}
            style={{
              padding: '0.6rem 1rem',
              background: '#dc3545',
              color: '#fff',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            Stop
          </button>
        )}
      </div>

      {/* Status indicator */}
      <div style={{ marginBottom: '0.75rem', fontSize: '0.82rem' }}>
        Status:{' '}
        <strong style={{ color: statusColor }}>
          {statusText}
          {isStreaming && statusText === 'Streaming...' ? ' ▌' : ''}
        </strong>
      </div>

      <StreamOutput text={outputText} />
      <TelemetryBar data={telemetry} />
    </div>
  )
}
