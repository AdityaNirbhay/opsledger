import { useState, useRef } from 'react'
import { streamSOPAnswer } from '../api/streamClient'
import StreamOutput from './StreamOutput'
import TelemetryBar from './TelemetryBar'
import { T, STATUS_COLOR } from '../theme'

const PRESETS = [
  { label: 'Invoice tolerance', query: 'What is the invoice tolerance threshold for auto-approval?' },
  { label: 'PO quantity mismatch', query: 'When does a billed quantity exceeding the PO quantity require an amendment?' },
  { label: 'Vendor onboarding', query: 'What documents are required to verify a new vendor\'s bank details?' },
  { label: 'Out-of-scope test', query: 'What is the company policy on cryptocurrency payments?' },
]

export default function CommandConsole({ token }) {
  const [query, setQuery]           = useState('')
  const [statusText, setStatusText] = useState('Idle')
  const [outputText, setOutputText] = useState('')
  const [telemetry, setTelemetry]   = useState(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [inputFocused, setInputFocused] = useState(false)
  const [hoveredChip, setHoveredChip]   = useState(null)
  const abortRef = useRef(null)
  const inputRef = useRef(null)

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
        token,
        signal: controller.signal,
        onStatus:    ({ step }) => setStatusText(step),
        onToken:     ({ text }) => setOutputText((prev) => prev + text),
        onTelemetry: (data) => setTelemetry(data),
        onError:     ({ message }) => {
          setStatusText('Error')
          setOutputText((prev) => prev + (prev ? '\n\n' : '') + `⚠ ${message}`)
        },
        onDone: () => setStatusText('Completed'),
      })
    } catch (err) {
      setStatusText(err.name === 'AbortError' ? 'Aborted' : 'Error')
    } finally {
      setIsStreaming(false)
    }
  }

  function handleStop() {
    abortRef.current?.abort()
    setStatusText('Aborted')
  }

  function handleChip(preset) {
    setQuery(preset.query)
    inputRef.current?.focus()
  }

  const statusColor = STATUS_COLOR[statusText] ?? T.textMuted
  const isActive    = statusText !== 'Idle' && statusText !== 'Completed' && statusText !== 'Aborted' && statusText !== 'Error'

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      maxWidth: '760px',
      width: '100%',
      margin: '0 auto',
      padding: '2rem 1.5rem 1.5rem',
      gap: '1.25rem',
      height: '100%',
      overflow: 'hidden',
    }}>

      {/* Page heading */}
      <div>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: T.text, marginBottom: '0.3rem' }}>
          SOP Q&A Console
        </h2>
        <p style={{ fontSize: '0.83rem', color: T.textMuted }}>
          Answers are grounded strictly in your loaded Standard Operating Procedures.
        </p>
      </div>

      {/* Preset chips */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            onClick={() => handleChip(p)}
            onMouseEnter={() => setHoveredChip(p.label)}
            onMouseLeave={() => setHoveredChip(null)}
            style={{
              padding: '0.35rem 0.9rem',
              borderRadius: '999px',
              border: `1px solid ${hoveredChip === p.label ? T.accent : T.border}`,
              background: hoveredChip === p.label ? T.accentMuted : 'transparent',
              color: hoveredChip === p.label ? T.accent : T.textSecondary,
              fontSize: '0.8rem',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              whiteSpace: 'nowrap',
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Output area — grows to fill space */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: 0 }}>
        {outputText ? (
          <>
            {/* AI label */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{
                width: '22px', height: '22px', borderRadius: '6px',
                background: T.accentMuted, border: `1px solid ${T.accent}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
              }}>
                <svg width="11" height="11" viewBox="0 0 11 11" fill="none">
                  <circle cx="5.5" cy="5.5" r="2.5" fill={T.accent} />
                </svg>
              </div>
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: T.textSecondary, letterSpacing: '0.03em' }}>
                OPSLEDGER AI
              </span>
            </div>
            <StreamOutput text={outputText} isStreaming={isStreaming} />
            <TelemetryBar data={telemetry} />
          </>
        ) : (
          /* Empty state */
          !isStreaming && (
            <div style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.75rem',
              color: T.textMuted,
              paddingBottom: '4rem',
            }}>
              <svg width="40" height="40" viewBox="0 0 40 40" fill="none" opacity="0.4">
                <rect width="40" height="40" rx="10" fill={T.accent} />
                <path d="M12 20h16M20 12v16" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
              <p style={{ fontSize: '0.88rem', textAlign: 'center' }}>
                Pick a preset or type a question below
              </p>
            </div>
          )
        )}

        {/* Loading shimmer when streaming but no text yet */}
        {isStreaming && !outputText && (
          <div style={{ display: 'flex', gap: '0.4rem', padding: '0.5rem 0', alignItems: 'center' }}>
            {[0, 1, 2].map((i) => (
              <div key={i} className="dot-pulse" style={{
                width: '6px', height: '6px', borderRadius: '50%',
                background: T.accent,
                animationDelay: `${i * 0.2}s`,
              }} />
            ))}
          </div>
        )}
      </div>

      {/* Bottom: status + input */}
      <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>

        {/* Status row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', paddingLeft: '0.25rem' }}>
          <div
            className={isActive ? 'dot-pulse' : ''}
            style={{
              width: '7px', height: '7px', borderRadius: '50%',
              background: statusColor, flexShrink: 0,
            }}
          />
          <span style={{ fontSize: '0.75rem', color: statusColor }}>{statusText}</span>
        </div>

        {/* Input box */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          background: T.surface,
          border: `1px solid ${inputFocused ? T.borderFocus : T.border}`,
          borderRadius: '12px',
          padding: '0.65rem 0.65rem 0.65rem 1rem',
          transition: 'border-color 0.15s ease',
        }}>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSubmit()}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            placeholder="Ask about a procurement or operations policy..."
            style={{
              flex: 1,
              background: 'transparent',
              border: 'none',
              color: T.text,
              fontSize: '0.92rem',
              lineHeight: '1.4',
            }}
          />

          {isStreaming ? (
            <button
              onClick={handleStop}
              title="Stop generation"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '34px', height: '34px', borderRadius: '8px', flexShrink: 0,
                background: T.error, border: 'none', cursor: 'pointer',
              }}
            >
              {/* Stop square icon */}
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <rect x="1" y="1" width="10" height="10" rx="2" fill="#fff" />
              </svg>
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!query.trim()}
              title="Send (Enter)"
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '34px', height: '34px', borderRadius: '8px', flexShrink: 0,
                background: query.trim() ? T.accent : T.surfaceRaised,
                border: 'none',
                cursor: query.trim() ? 'pointer' : 'not-allowed',
                transition: 'background 0.15s ease',
              }}
            >
              {/* Send arrow icon */}
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M7 2L12 7L7 12M2 7H12" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>

        <p style={{ fontSize: '0.72rem', color: T.textMuted, textAlign: 'center' }}>
          Answers are grounded in loaded SOPs only · Press Enter to send
        </p>
      </div>
    </div>
  )
}
