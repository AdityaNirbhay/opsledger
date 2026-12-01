import CommandConsole from './components/CommandConsole'
import { T } from './theme'

export default function App() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: T.bg }}>
      {/* Header */}
      <header style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        padding: '0 1.5rem',
        height: '52px',
        borderBottom: `1px solid ${T.border}`,
        flexShrink: 0,
      }}>
        {/* Logo mark */}
        <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
          <rect width="22" height="22" rx="6" fill={T.accent} />
          <path d="M6 11h10M11 6v10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span style={{ fontWeight: 600, fontSize: '0.95rem', color: T.text, letterSpacing: '-0.01em' }}>
          OpsLedger
        </span>
        <span style={{ fontWeight: 400, fontSize: '0.95rem', color: T.textMuted }}>AI</span>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <CommandConsole />
      </main>
    </div>
  )
}
