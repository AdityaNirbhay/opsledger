import { T } from '../theme'

export default function StreamOutput({ text, isStreaming }) {
  if (!text) return null

  return (
    <div style={{
      background: T.surface,
      border: `1px solid ${T.border}`,
      borderRadius: '12px',
      padding: '1.25rem 1.5rem',
      lineHeight: '1.75',
      fontSize: '0.95rem',
      color: T.text,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      maxHeight: '420px',
      overflowY: 'auto',
    }}>
      {text}
      {isStreaming && <span className="cursor-blink" />}
    </div>
  )
}
