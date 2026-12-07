import { describe, it, expect } from 'vitest'
import { loginSchema, registerSchema } from './auth'

const validRegister = {
  username: 'samuel_01',
  password: 'uma-senha-forte-123',
  inviteCode: 'codigo-do-grupo'
}

describe('registerSchema', () => {
  it('aceita dados válidos', () => {
    expect(registerSchema.safeParse(validRegister).success).toBe(true)
  })

  it('remove espaços do nome de usuário e do código', () => {
    const result = registerSchema.safeParse({
      ...validRegister,
      username: '  samuel_01  ',
      inviteCode: ' codigo '
    })

    expect(result.success).toBe(true)
    expect(result.success && result.data.username).toBe('samuel_01')
    expect(result.success && result.data.inviteCode).toBe('codigo')
  })

  it('rejeita nome de usuário curto, longo ou com caracteres inválidos', () => {
    expect(registerSchema.safeParse({ ...validRegister, username: 'ab' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...validRegister, username: 'a'.repeat(33) }).success).toBe(
      false
    )
    expect(registerSchema.safeParse({ ...validRegister, username: 'sam uel' }).success).toBe(false)
    expect(registerSchema.safeParse({ ...validRegister, username: 'samuel@x' }).success).toBe(false)
  })

  it('rejeita senha curta ou longa demais', () => {
    expect(registerSchema.safeParse({ ...validRegister, password: '123456789' }).success).toBe(
      false
    )
    expect(registerSchema.safeParse({ ...validRegister, password: 'a'.repeat(129) }).success).toBe(
      false
    )
  })

  it('exige o código de convite', () => {
    expect(registerSchema.safeParse({ ...validRegister, inviteCode: '   ' }).success).toBe(false)
    expect(
      registerSchema.safeParse({ username: 'samuel', password: validRegister.password }).success
    ).toBe(false)
  })
})

describe('loginSchema', () => {
  it('aceita usuário e senha preenchidos', () => {
    expect(loginSchema.safeParse({ username: 'samuel', password: 'x' }).success).toBe(true)
  })

  it('rejeita campos vazios', () => {
    expect(loginSchema.safeParse({ username: '', password: 'x' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'samuel', password: '' }).success).toBe(false)
  })
})
