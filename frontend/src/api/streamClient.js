/**
 * Streams a SOP Q&A response from the backend over Server-Sent Events (SSE).
 *
 * Uses fetch + ReadableStream instead of EventSource because EventSource
 * only supports GET requests, but our endpoint requires POST with a body.
 *
 * @param {object} opts
 * @param {string}   opts.query       - The user's question
 * @param {AbortSignal} opts.signal   - AbortController signal (for Stop button)
 * @param {function} opts.onStatus    - Called with { step: string } status events
 * @param {function} opts.onToken     - Called with { text: string } for each token
 * @param {function} opts.onTelemetry - Called with telemetry object at end of stream
 * @param {function} opts.onError     - Called with { message: string } on errors
 * @param {function} opts.onDone      - Called when stream completes normally
 */
export async function streamSOPAnswer({ query, token, signal, onStatus, onToken, onTelemetry, onError, onDone }) {
  const response = await fetch('/api/v1/qa/stream', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ query }),
    signal,
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(`HTTP ${response.status}: ${text}`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    // Decode this chunk and add to buffer
    buffer += decoder.decode(value, { stream: true })

    // Split on SSE event boundary (double newline)
    // The last element may be an incomplete event — keep it in the buffer
    const events = buffer.split('\n\n')
    buffer = events.pop()

    for (const eventText of events) {
      if (!eventText.trim()) continue

      // Parse "event: <type>" and "data: <payload>" lines
      let eventType = 'message'
      let dataLine = ''

      for (const line of eventText.split('\n')) {
        if (line.startsWith('event: ')) {
          eventType = line.slice(7).trim()
        } else if (line.startsWith('data: ')) {
          dataLine = line.slice(6).trim()
        }
      }

      if (!dataLine) continue

      switch (eventType) {
        case 'status':
          onStatus?.(JSON.parse(dataLine))
          break
        case 'token':
          onToken?.(JSON.parse(dataLine))
          break
        case 'telemetry':
          onTelemetry?.(JSON.parse(dataLine))
          break
        case 'error':
          onError?.(JSON.parse(dataLine))
          break
        case 'done':
          onDone?.()
          return // stop reading — stream is complete
      }
    }
  }
}
