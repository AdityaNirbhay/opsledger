import { useState, useEffect } from 'react'
import CommandConsole from './components/CommandConsole'
import DocumentWorkbench from './pages/DocumentWorkbench'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import { T } from './theme'

const STORAGE_KEY = 'opsledger_user'

export default function App() {
  const [page, setPage] = useState('login')         // 'login' | 'register' | 'app'
  const [user, setUser] = useState(null)             // { name, email, access_token }
  const [activeView, setActiveView] = useState('console') // 'console' | 'workbench'

  // On first load, restore session from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        setUser(JSON.parse(saved))
        setPage('app')
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY)
    }
  }, [])

  function handleAuthSuccess(data) {
    // data = { access_token, name, email }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    setUser(data)
    setPage('app')
  }

  function handleLogout() {
    localStorage.removeItem(STORAGE_KEY)
    setUser(null)
    setPage('login')
  }

  // ── Auth screens ──────────────────────────────────────────────────────────
  if (page === 'login') {
    return <LoginPage onSuccess={handleAuthSuccess} onGoRegister={() => setPage('register')} />
  }
  if (page === 'register') {
    return <RegisterPage onSuccess={handleAuthSuccess} onGoLogin={() => setPage('login')} />
  }

  // ── Main app ──────────────────────────────────────────────────────────────
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: T.bg }}>
      {/* Header */}
      <header style={{
        display: 'flex', alignItems: 'center',
        padding: '0 1.5rem', height: '52px',
        borderBottom: `1px solid ${T.border}`,
        flexShrink: 0,
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
          <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
            <rect width="22" height="22" rx="6" fill={T.accent} />
            <path d="M6 11h10M11 6v10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: T.text }}>OpsLedger</span>
          <span style={{ fontWeight: 400, fontSize: '0.95rem', color: T.textMuted }}>AI</span>
        </div>

        {/* Nav tabs */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
          {[
            { key: 'console', label: 'Command Console' },
            { key: 'workbench', label: 'Document Workbench' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveView(tab.key)}
              style={{
                background: activeView === tab.key ? `${T.accent}22` : 'transparent',
                border: `1px solid ${activeView === tab.key ? T.accent : T.border}`,
                borderRadius: '6px',
                color: activeView === tab.key ? T.accent : T.textSecondary,
                fontSize: '0.78rem',
                fontWeight: activeView === tab.key ? 600 : 400,
                padding: '0.3rem 0.85rem',
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* User info + logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span style={{ fontSize: '0.82rem', color: T.textSecondary }}>
            {user?.name}
          </span>
          <button
            onClick={handleLogout}
            style={{
              background: 'transparent',
              border: `1px solid ${T.border}`,
              borderRadius: '6px',
              color: T.textSecondary,
              fontSize: '0.78rem',
              padding: '0.3rem 0.75rem',
              cursor: 'pointer',
            }}
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Main content */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {activeView === 'console'
          ? <CommandConsole token={user?.access_token} />
          : <DocumentWorkbench token={user?.access_token} />
        }
      </main>
    </div>
  )
}
