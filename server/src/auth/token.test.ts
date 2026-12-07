import { describe, it, expect } from 'vitest'
import { generateSessionToken, hashSessionToken, safeEqual } from './token'

describe('generateSessionToken', () => {
  it('gera tokens longos e diferentes a cada chamada', () => {
    const first = generateSessionToken()
    const second = generateSessionToken()

    expect(first.length >= 40).toBe(true)
    expect(first === second).toBe(false)
  })

  it('usa apenas caracteres seguros para cabeçalhos', () => {
    expect(/^[A-Za-z0-9_-]+$/.test(generateSessionToken())).toBe(true)
  })
})

describe('hashSessionToken', () => {
  it('sempre devolve o mesmo hash para o mesmo token', () => {
    expect(hashSessionToken('abc')).toBe(hashSessionToken('abc'))
  })

  it('devolve 64 caracteres hexadecimais e não revela o token', () => {
    const hash = hashSessionToken('abc')

    expect(/^[0-9a-f]{64}$/.test(hash)).toBe(true)
    expect(hash.includes('abc')).toBe(false)
  })

  it('tokens diferentes geram hashes diferentes', () => {
    expect(hashSessionToken('abc') === hashSessionToken('abd')).toBe(false)
  })
})

describe('safeEqual', () => {
  it('compara textos', () => {
    expect(safeEqual('segredo', 'segredo')).toBe(true)
    expect(safeEqual('segredo', 'segredO')).toBe(false)
    expect(safeEqual('segredo', 'segredo-maior')).toBe(false)
  })
})
