import { T } from '../theme'

export default function TelemetryBar({ data }) {
  if (!data) return null

  const { ttft_ms, total_ms, input_tokens, output_tokens, cost_usd } = data

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '0.25rem 1.5rem',
      padding: '0.6rem 0.25rem',
      fontSize: '0.75rem',
      color: T.textMuted,
      borderTop: `1px solid ${T.borderSubtle}`,
    }}>
      <Metric label="TTFT" value={`${ttft_ms} ms`} />
      <Metric label="Total" value={`${total_ms} ms`} />
      <Metric label="Input" value={`${input_tokens.toLocaleString()} tok`} />
      <Metric label="Output" value={`${output_tokens.toLocaleString()} tok`} />
      <Metric label="Cost" value={`$${cost_usd}`} highlight />
    </div>
  )
}

function Metric({ label, value, highlight }) {
  return (
    <span>
      <span style={{ color: '#5C5955' }}>{label} </span>
      <span style={{ color: highlight ? T.accent : T.textSecondary, fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </span>
    </span>
  )
}
