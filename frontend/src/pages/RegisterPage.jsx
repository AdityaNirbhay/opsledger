import { useState } from 'react'
import { register } from '../api/authClient'
import { T } from '../theme'
import { AuthLayout, Field, AuthInput, SubmitButton, ErrorBox } from './LoginPage'

export default function RegisterPage({ onSuccess, onGoLogin }) {
  const [name, setName]         = useState('')
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [error, setError]       = useState('')
  const [loading, setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setLoading(true)
    try {
      const data = await register(name, email, password)
      onSuccess(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Start using OpsLedger AI">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <Field label="Full name">
          <AuthInput
            type="text" value={name} required
            placeholder="Aditya Nirbhay"
            onChange={e => setName(e.target.value)}
          />
        </Field>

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
            placeholder="Min. 6 characters"
            onChange={e => setPassword(e.target.value)}
          />
        </Field>

        {error && <ErrorBox message={error} />}

        <SubmitButton loading={loading}>Create account</SubmitButton>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1.25rem', fontSize: '0.84rem', color: T.textMuted }}>
        Already have an account?{' '}
        <button onClick={onGoLogin} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          color: T.accent, fontSize: 'inherit', padding: 0, textDecoration: 'underline',
        }}>Sign in</button>
      </p>
    </AuthLayout>
  )
}
