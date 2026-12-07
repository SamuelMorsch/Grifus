import { describe, it, expect } from 'vitest'
import { createAuthService } from './service'
import type { AuthRepository, UserRecord } from './service'
import { AppError } from '../errors'

interface SessionRecord {
  userId: string
  tokenHash: string
  expiresAt: Date
}

// Banco de dados falso, só na memória, que imita as regras do PostgreSQL (nome único sem diferenciar maiúsculas).
function createFakeRepository() {
  const users: UserRecord[] = []
  const sessions: SessionRecord[] = []

  const repository: AuthRepository = {
    async findUserByUsername(username) {
      return users.find((user) => user.username.toLowerCase() === username.toLowerCase()) ?? null
    },
    async createUser({ username, passwordHash }) {
      const user: UserRecord = {
        id: `user-${users.length + 1}`,
        username,
        passwordHash,
        createdAt: new Date()
      }

      users.push(user)

      return user
    },
    async createSession({ userId, tokenHash, expiresAt }) {
      sessions.push({ userId, tokenHash, expiresAt })
    },
    async findUserBySessionToken(tokenHash, now) {
      const session = sessions.find((item) => item.tokenHash === tokenHash && item.expiresAt > now)

      return users.find((user) => user.id === session?.userId) ?? null
    },
    async deleteSession(tokenHash) {
      const index = sessions.findIndex((item) => item.tokenHash === tokenHash)

      if (index >= 0) sessions.splice(index, 1)
    }
  }

  return { repository, users, sessions }
}

const registerInput = {
  username: 'samuel',
  password: 'uma-senha-forte-123',
  inviteCode: 'codigo-do-grupo'
}

function createService(overrides: { registrationCode?: string | null; now?: () => Date } = {}) {
  const fake = createFakeRepository()

  const service = createAuthService(fake.repository, {
    registrationCode:
      overrides.registrationCode === undefined ? 'codigo-do-grupo' : overrides.registrationCode,
    sessionDays: 30,
    now: overrides.now
  })

  return { service, ...fake }
}

describe('register', () => {
  it('cria o usuário e já devolve uma sessão', async () => {
    const { service, users, sessions } = createService()

    const result = await service.register(registerInput)

    expect(result.user.username).toBe('samuel')
    expect(result.token.length >= 40).toBe(true)
    expect(users.length).toBe(1)
    expect(sessions.length).toBe(1)
  })

  it('não guarda a senha nem o token em texto', async () => {
    const { service, users, sessions } = createService()

    const result = await service.register(registerInput)

    expect(users[0].passwordHash.includes(registerInput.password)).toBe(false)
    expect(sessions[0].tokenHash === result.token).toBe(false)
  })

  it('não devolve a senha na resposta', async () => {
    const { service } = createService()

    const result = await service.register(registerInput)

    expect(JSON.stringify(result).includes('passwordHash')).toBe(false)
    expect(JSON.stringify(result).includes(registerInput.password)).toBe(false)
  })

  it('recusa quando o cadastro está fechado', async () => {
    const { service } = createService({ registrationCode: null })

    await expect(service.register(registerInput)).rejects.toMatchObject({
      code: 'registration_closed'
    })
  })

  it('recusa um código de convite errado', async () => {
    const { service, users } = createService()

    await expect(
      service.register({ ...registerInput, inviteCode: 'codigo-errado' })
    ).rejects.toMatchObject({ code: 'invalid_invite_code', status: 403 })

    expect(users.length).toBe(0)
  })

  it('recusa nome de usuário repetido, sem diferenciar maiúsculas', async () => {
    const { service } = createService()

    await service.register(registerInput)

    await expect(service.register({ ...registerInput, username: 'SAMUEL' })).rejects.toMatchObject({
      code: 'username_taken',
      status: 409
    })
  })

  it('lança AppError', async () => {
    const { service } = createService({ registrationCode: null })

    await expect(service.register(registerInput)).rejects.toBeInstanceOf(AppError)
  })
})

describe('login', () => {
  it('entra com a senha correta', async () => {
    const { service } = createService()

    await service.register(registerInput)

    const result = await service.login({ username: 'samuel', password: registerInput.password })

    expect(result.user.username).toBe('samuel')
    expect(result.token.length >= 40).toBe(true)
  })

  it('aceita o nome de usuário com outras maiúsculas', async () => {
    const { service } = createService()

    await service.register(registerInput)

    const result = await service.login({ username: 'SaMuEl', password: registerInput.password })

    expect(result.user.username).toBe('samuel')
  })

  it('recusa senha errada', async () => {
    const { service } = createService()

    await service.register(registerInput)

    await expect(
      service.login({ username: 'samuel', password: 'senha-totalmente-errada' })
    ).rejects.toMatchObject({ code: 'invalid_credentials', status: 401 })
  })

  it('usa a mesma resposta para usuário inexistente', async () => {
    const { service } = createService()

    await expect(
      service.login({ username: 'fantasma', password: 'qualquer-senha-123' })
    ).rejects.toMatchObject({
      code: 'invalid_credentials',
      status: 401,
      message: 'Usuário ou senha incorretos.'
    })
  })

  it('cada login gera um token novo', async () => {
    const { service } = createService()

    await service.register(registerInput)

    const first = await service.login({ username: 'samuel', password: registerInput.password })
    const second = await service.login({ username: 'samuel', password: registerInput.password })

    expect(first.token === second.token).toBe(false)
  })
})

describe('authenticate e logout', () => {
  it('reconhece o dono de um token válido', async () => {
    const { service } = createService()
    const { token } = await service.register(registerInput)

    const user = await service.authenticate(token)

    expect(user?.username).toBe('samuel')
  })

  it('não reconhece um token desconhecido', async () => {
    const { service } = createService()

    expect(await service.authenticate('token-que-nao-existe')).toBeNull()
  })

  it('o token expira depois dos dias configurados', async () => {
    let currentTime = new Date('2026-12-01T12:00:00.000Z')
    const { service } = createService({ now: () => currentTime })
    const { token } = await service.register(registerInput)

    currentTime = new Date('2026-12-30T12:00:00.000Z')
    expect((await service.authenticate(token))?.username).toBe('samuel')

    currentTime = new Date('2026-12-31T12:00:01.000Z')
    expect(await service.authenticate(token)).toBeNull()
  })

  it('o logout invalida só aquele token', async () => {
    const { service } = createService()

    await service.register(registerInput)

    const first = await service.login({ username: 'samuel', password: registerInput.password })
    const second = await service.login({ username: 'samuel', password: registerInput.password })

    await service.logout(first.token)

    expect(await service.authenticate(first.token)).toBeNull()
    expect((await service.authenticate(second.token))?.username).toBe('samuel')
  })
})
