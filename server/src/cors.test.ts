import { describe, it, expect } from 'vitest'
import { isOriginAllowed } from './cors'

const allowed = ['http://localhost:5173']

describe('isOriginAllowed', () => {
  it('aceita chamadas sem origem (fora do navegador)', () => {
    expect(isOriginAllowed(undefined, allowed)).toBe(true)
  })

  it('aceita o app instalado, que usa a origem "null"', () => {
    expect(isOriginAllowed('null', allowed)).toBe(true)
  })

  it('aceita os endereços da lista', () => {
    expect(isOriginAllowed('http://localhost:5173', allowed)).toBe(true)
  })

  it('recusa qualquer outro site', () => {
    expect(isOriginAllowed('https://site-malicioso.com', allowed)).toBe(false)
    expect(isOriginAllowed('http://localhost:5174', allowed)).toBe(false)
    expect(isOriginAllowed('http://localhost:5173.evil.com', allowed)).toBe(false)
  })

  it('recusa tudo quando a lista está vazia, menos o app instalado e chamadas sem origem', () => {
    expect(isOriginAllowed('http://localhost:5173', [])).toBe(false)
    expect(isOriginAllowed('null', [])).toBe(true)
  })
})
