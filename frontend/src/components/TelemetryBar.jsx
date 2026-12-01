export default function TelemetryBar({ data }) {
  if (!data) return null

  const { ttft_ms, total_ms, input_tokens, output_tokens, cost_usd } = data

  return (
    <div style={{
      display: 'flex',
      flexWrap: 'wrap',
      gap: '1.25rem',
      fontSize: '0.78rem',
      color: '#6c757d',
      background: '#f1f3f5',
      border: '1px solid #dee2e6',
      borderRadius: '4px',
      padding: '0.5rem 1rem',
    }}>
      <Metric label="TTFT" value={`${ttft_ms} ms`} />
      <Metric label="Total" value={`${total_ms} ms`} />
      <Metric label="Input tokens" value={input_tokens.toLocaleString()} />
      <Metric label="Output tokens" value={output_tokens.toLocaleString()} />
      <Metric label="Est. cost" value={`$${cost_usd}`} />
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <span>
      {label}: <strong style={{ color: '#343a40' }}>{value}</strong>
    </span>
  )
}
