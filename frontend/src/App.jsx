import CommandConsole from './components/CommandConsole'

function App() {
  return (
    <div>
      <header style={{ background: '#0d6efd', color: '#fff', padding: '0.75rem 2rem' }}>
        <h1 style={{ margin: 0, fontSize: '1.25rem', fontFamily: 'system-ui, sans-serif' }}>
          OpsLedger AI
        </h1>
      </header>
      <CommandConsole />
    </div>
  )
}

export default App
