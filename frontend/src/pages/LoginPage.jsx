import { useState } from 'react'
import { login } from '../api/authClient'
import { T } from '../theme'

export default function LoginPage({ onSuccess, onGoRegister }) {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const data = await login(email, password)
      onSuccess(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to your OpsLedger account">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Email">
          <AuthInput
            type="email" value={email} required
            placeholder="you@company.com"
            onChange={e => setEmail(e.target.value)}
          />
        </Field>

        <Field label="Password">
          <AuthInput
            type="password" value={password} required
            placeholder="••••••••"
            onChange={e => setPassword(e.target.value)}
          />
        </Field>

        {error && <ErrorBox message={error} />}

        <SubmitButton loading={loading}>Sign in</SubmitButton>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.84rem', color: T.textMuted }}>
        Don't have an account?{' '}
        <button onClick={onGoRegister} style={linkStyle}>Create one</button>
      </p>
    </AuthLayout>
  )
}


// ── Shared layout & small components ─────────────────────────────────────────

export function AuthLayout({ title, subtitle, children }) {
  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', background: T.bg, padding: '1.5rem',
    }}>
      <div style={{
        width: '100%', maxWidth: '400px',
        background: T.surface,
        border: `1px solid ${T.border}`,
        borderRadius: '16px',
        padding: '2.5rem 2rem',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2rem', justifyContent: 'center' }}>
          <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
            <rect width="26" height="26" rx="7" fill={T.accent} />
            <path d="M7 13h12M13 7v12" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          <span style={{ fontWeight: 700, fontSize: '1.1rem', color: T.text }}>OpsLedger</span>
          <span style={{ fontWeight: 400, fontSize: '1.1rem', color: T.textMuted }}>AI</span>
        </div>

        <h2 style={{ fontSize: '1.2rem', fontWeight: 600, color: T.text, textAlign: 'center', marginBottom: '0.3rem' }}>
          {title}
        </h2>
        <p style={{ fontSize: '0.83rem', color: T.textMuted, textAlign: 'center', marginBottom: '1.75rem' }}>
          {subtitle}
        </p>

        {children}
      </div>
    </div>
  )
}

export function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
      <label style={{ fontSize: '0.8rem', fontWeight: 500, color: T.textSecondary }}>{label}</label>
      {children}
    </div>
  )
}

export function AuthInput({ ...props }) {
  const [focused, setFocused] = useState(false)
  return (
    <input
      {...props}
      onFocus={e => { setFocused(true); props.onFocus?.(e) }}
      onBlur={e => { setFocused(false); props.onBlur?.(e) }}
      style={{
        background: T.bg,
        border: `1px solid ${focused ? T.borderFocus : T.border}`,
        borderRadius: '8px',
        padding: '0.65rem 0.85rem',
        color: T.text,
        fontSize: '0.9rem',
        outline: 'none',
        width: '100%',
        transition: 'border-color 0.15s',
      }}
    />
  )
}

export function SubmitButton({ loading, children }) {
  return (
    <button
      type="submit"
      disabled={loading}
      style={{
        marginTop: '0.25rem',
        padding: '0.7rem',
        background: loading ? T.surfaceRaised : T.accent,
        color: '#fff',
        border: 'none',
        borderRadius: '8px',
        fontWeight: 600,
        fontSize: '0.9rem',
        cursor: loading ? 'not-allowed' : 'pointer',
        transition: 'background 0.15s',
      }}
    >
      {loading ? 'Please wait…' : children}
    </button>
  )
}

export function ErrorBox({ message }) {
  return (
    <div style={{
      background: T.errorMuted,
      border: `1px solid ${T.error}`,
      borderRadius: '8px',
      padding: '0.6rem 0.85rem',
      fontSize: '0.83rem',
      color: T.error,
    }}>
      {message}
    </div>
  )
}

const linkStyle = {
  background: 'none', border: 'none', cursor: 'pointer',
  color: T.accent, fontSize: 'inherit', padding: 0,
  textDecoration: 'underline',
}
