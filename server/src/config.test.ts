import { describe, it, expect } from 'vitest'
import { loadConfig } from './config'

const baseEnv = { DATABASE_URL: 'postgres://u:p@localhost:5432/db' }

describe('loadConfig', () => {
  it('usa valores padrão quando só a conexão com o banco é informada', () => {
    const config = loadConfig(baseEnv)

    expect(config.HOST).toBe('127.0.0.1')
    expect(config.PORT).toBe(4000)
    expect(config.SESSION_DAYS).toBe(30)
    expect(config.REGISTRATION_CODE).toBe(undefined)
  })

  it('converte a porta e os dias de texto para número', () => {
    const config = loadConfig({ ...baseEnv, PORT: '5000', SESSION_DAYS: '7' })

    expect(config.PORT).toBe(5000)
    expect(config.SESSION_DAYS).toBe(7)
  })

  it('separa os endereços permitidos do CORS', () => {
    expect(loadConfig(baseEnv).CORS_ORIGINS.join('|')).toBe(
      'http://localhost:5173|http://127.0.0.1:5173'
    )

    const config = loadConfig({ ...baseEnv, CORS_ORIGINS: ' http://a.com , http://b.com ,, ' })

    expect(config.CORS_ORIGINS.join('|')).toBe('http://a.com|http://b.com')
  })

  it('exige a conexão com o banco', () => {
    expect(() => loadConfig({})).toThrow('DATABASE_URL')
  })

  it('rejeita código de cadastro curto', () => {
    expect(() => loadConfig({ ...baseEnv, REGISTRATION_CODE: 'curto' })).toThrow(
      'REGISTRATION_CODE'
    )
  })

  it('rejeita porta inválida', () => {
    expect(() => loadConfig({ ...baseEnv, PORT: '70000' })).toThrow('PORT')
  })
})
