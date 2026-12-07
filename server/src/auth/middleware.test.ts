import { describe, it, expect } from 'vitest'
import { readBearerToken } from './middleware'

describe('readBearerToken', () => {
  it('lê o token de um cabeçalho válido', () => {
    expect(readBearerToken('Bearer abc123')).toBe('abc123')
  })

  it('aceita "bearer" em minúsculas', () => {
    expect(readBearerToken('bearer abc123')).toBe('abc123')
  })

  it('devolve null quando não há cabeçalho', () => {
    expect(readBearerToken(undefined)).toBeNull()
    expect(readBearerToken('')).toBeNull()
  })

  it('devolve null para outros tipos de autenticação ou sem token', () => {
    expect(readBearerToken('Basic abc123')).toBeNull()
    expect(readBearerToken('Bearer')).toBeNull()
    expect(readBearerToken('abc123')).toBeNull()
  })
})
