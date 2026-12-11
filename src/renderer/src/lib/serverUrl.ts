export const DEFAULT_SERVER_URL = 'http://localhost:4000'

// Aceita o que a pessoa digitar (com ou sem "http://", com barra no final) e devolve
// o endereço limpo, ou null se não for um endereço válido.
export function normalizeServerUrl(input: string): string | null {
  const trimmed = input.trim()

  if (!trimmed) return null

  const withProtocol = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`

  try {
    const url = new URL(withProtocol)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname) return null

    return `${url.protocol}//${url.host}`
  } catch {
    return null
  }
}
