export const phononModel = 'gradium/phonon-40m-en'
export const phononSetup =
  'Start the local Gradium speech server with PTTS_MODEL=hf://gradium/phonon-40m-en. See the Read aloud guide.'

export function phononEndpoint() {
  const port = process.env.JANOTATE_PHONON_PORT ?? '8880'
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535)
    throw Error('JANOTATE_PHONON_PORT must be a local port number.')
  return 'http://127.0.0.1:' + port + '/v1'
}

// Gradium accepts but ignores the model in a speech request. Verify the loaded
// checkpoint before sending any review text, including after a server restart.
export async function phononReady(signal?: AbortSignal) {
  try {
    const timeout = AbortSignal.timeout(2000)
    const response = await fetch(phononEndpoint() + '/models', {
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    if (!response.ok) return false
    const list = await response.json()
    return (
      Array.isArray(list.data) &&
      list.data.some(
        (m) =>
          m.owned_by === 'gradium' &&
          (m.id === phononModel || m.id === 'phonon-40m-en'),
      )
    )
  } catch {
    return false
  }
}
