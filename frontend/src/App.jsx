import { useState } from 'react'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function fetchHello() {
    setLoading(true)
    try {
      const res = await fetch('/api/hello')
      const data = await res.json()
      setMessage(data.message)
    } catch (err) {
      setMessage('Error: could not reach backend')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ fontFamily: 'sans-serif', padding: '2rem' }}>
      <h1>OpsLedger</h1>
      <button onClick={fetchHello} disabled={loading}>
        {loading ? 'Loading...' : 'Ping Backend'}
      </button>
      {message && <p>{message}</p>}
    </div>
  )
}

export default App
