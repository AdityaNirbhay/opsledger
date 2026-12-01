export default function StreamOutput({ text }) {
  if (!text) return null

  return (
    <div style={{
      background: '#f8f9fa',
      border: '1px solid #dee2e6',
      borderRadius: '6px',
      padding: '1rem 1.25rem',
      whiteSpace: 'pre-wrap',
      fontFamily: 'Georgia, serif',
      fontSize: '0.95rem',
      lineHeight: '1.6',
      minHeight: '80px',
      marginBottom: '0.75rem',
      color: '#212529',
    }}>
      {text}
    </div>
  )
}
