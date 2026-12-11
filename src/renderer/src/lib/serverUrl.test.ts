import { describe, it, expect } from 'vitest'
import { DEFAULT_SERVER_URL, normalizeServerUrl } from './serverUrl'

describe('normalizeServerUrl', () => {
  it('mantém um endereço completo', () => {
    expect(normalizeServerUrl('http://localhost:4000')).toBe('http://localhost:4000')
  })

  it('acrescenta http:// quando falta', () => {
    expect(normalizeServerUrl('meu-pc.rede.ts.net:4000')).toBe('http://meu-pc.rede.ts.net:4000')
  })

  it('remove espaços, barra final e caminhos', () => {
    expect(normalizeServerUrl('  http://localhost:4000/  ')).toBe('http://localhost:4000')
    expect(normalizeServerUrl('http://localhost:4000/auth/login')).toBe('http://localhost:4000')
  })

  it('aceita https', () => {
    expect(normalizeServerUrl('https://grifus.exemplo.com')).toBe('https://grifus.exemplo.com')
  })

  it('recusa texto vazio, outros protocolos e endereços inválidos', () => {
    expect(normalizeServerUrl('')).toBeNull()
    expect(normalizeServerUrl('   ')).toBeNull()
    expect(normalizeServerUrl('ftp://servidor.com')).toBeNull()
    expect(normalizeServerUrl('javascript://x')).toBeNull()
    expect(normalizeServerUrl('http://')).toBeNull()
  })

  it('o endereço padrão é válido', () => {
    expect(normalizeServerUrl(DEFAULT_SERVER_URL)).toBe(DEFAULT_SERVER_URL)
  })
})
