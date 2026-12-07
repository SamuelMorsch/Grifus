import { describe, it, expect } from 'vitest'
import { hashPassword, verifyPassword } from './password'

describe('hashPassword e verifyPassword', () => {
  it('aceita a senha correta', async () => {
    const hash = await hashPassword('uma-senha-forte-123')

    expect(await verifyPassword('uma-senha-forte-123', hash)).toBe(true)
  })

  it('rejeita uma senha diferente', async () => {
    const hash = await hashPassword('uma-senha-forte-123')

    expect(await verifyPassword('outra-senha-forte-456', hash)).toBe(false)
    expect(await verifyPassword('', hash)).toBe(false)
  })

  it('não guarda a senha em texto e usa o formato esperado', async () => {
    const hash = await hashPassword('uma-senha-forte-123')

    expect(hash.includes('uma-senha-forte-123')).toBe(false)
    expect(hash.startsWith('scrypt$')).toBe(true)
    expect(hash.split('$').length).toBe(6)
  })

  it('gera hashes diferentes para a mesma senha (sal único)', async () => {
    const first = await hashPassword('uma-senha-forte-123')
    const second = await hashPassword('uma-senha-forte-123')

    expect(first === second).toBe(false)
  })

  it('rejeita hashes mal formados sem quebrar', async () => {
    expect(await verifyPassword('x', '')).toBe(false)
    expect(await verifyPassword('x', 'texto-qualquer')).toBe(false)
    expect(await verifyPassword('x', 'bcrypt$1$2$3$4$5')).toBe(false)
    expect(await verifyPassword('x', 'scrypt$abc$8$1$c2FsdA==$aGFzaA==')).toBe(false)
    expect(await verifyPassword('x', 'scrypt$32768$8$1$c2FsdA==$')).toBe(false)
  })
})
