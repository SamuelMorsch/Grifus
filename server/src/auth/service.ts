import type { AuthResponse, LoginInput, PublicUser, RegisterInput } from '@grifus/shared'
import { AppError } from '../errors'
import { hashPassword, verifyPassword } from './password'
import { generateSessionToken, hashSessionToken, safeEqual } from './token'

export interface UserRecord {
  id: string
  username: string
  passwordHash: string
  createdAt: Date
}

// Tudo que o serviço precisa do banco de dados. Os testes usam uma versão em memória.
export interface AuthRepository {
  findUserByUsername(username: string): Promise<UserRecord | null>
  createUser(input: { username: string; passwordHash: string }): Promise<UserRecord>
  createSession(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>
  findUserBySessionToken(tokenHash: string, now: Date): Promise<UserRecord | null>
  deleteSession(tokenHash: string): Promise<void>
}

export interface AuthOptions {
  // Código que o amigo precisa informar para criar conta; null = cadastro fechado.
  registrationCode: string | null
  sessionDays: number
  now?: () => Date
}

const DAY_IN_MS = 24 * 60 * 60 * 1000

// Hash de uma senha qualquer. Usado para gastar o mesmo tempo no login quando o usuário não existe,
// assim ninguém descobre quais nomes de usuário existem pelo tempo de resposta.
let dummyHash: Promise<string> | null = null

function getDummyHash(): Promise<string> {
  dummyHash ??= hashPassword('senha-que-nao-pertence-a-ninguem')

  return dummyHash
}

export function createAuthService(repository: AuthRepository, options: AuthOptions) {
  const now = options.now ?? (() => new Date())

  function toPublicUser(user: UserRecord): PublicUser {
    return { id: user.id, username: user.username }
  }

  async function openSession(user: UserRecord): Promise<AuthResponse> {
    const token = generateSessionToken()
    const expiresAt = new Date(now().getTime() + options.sessionDays * DAY_IN_MS)

    await repository.createSession({
      userId: user.id,
      tokenHash: hashSessionToken(token),
      expiresAt
    })

    return { token, user: toPublicUser(user) }
  }

  async function register(input: RegisterInput): Promise<AuthResponse> {
    if (options.registrationCode === null) {
      throw new AppError(403, 'registration_closed', 'O cadastro está fechado neste servidor.')
    }

    if (!safeEqual(input.inviteCode, options.registrationCode)) {
      throw new AppError(403, 'invalid_invite_code', 'Código de convite inválido.')
    }

    if (await repository.findUserByUsername(input.username)) {
      throw new AppError(409, 'username_taken', 'Este nome de usuário já está em uso.')
    }

    const passwordHash = await hashPassword(input.password)
    const user = await repository.createUser({ username: input.username, passwordHash })

    return openSession(user)
  }

  async function login(input: LoginInput): Promise<AuthResponse> {
    const user = await repository.findUserByUsername(input.username)
    const isValid = await verifyPassword(
      input.password,
      user ? user.passwordHash : await getDummyHash()
    )

    // A mesma mensagem para usuário inexistente e senha errada.
    if (!user || !isValid) {
      throw new AppError(401, 'invalid_credentials', 'Usuário ou senha incorretos.')
    }

    return openSession(user)
  }

  async function authenticate(token: string): Promise<PublicUser | null> {
    const user = await repository.findUserBySessionToken(hashSessionToken(token), now())

    return user ? toPublicUser(user) : null
  }

  async function logout(token: string): Promise<void> {
    await repository.deleteSession(hashSessionToken(token))
  }

  return { register, login, authenticate, logout }
}

export type AuthService = ReturnType<typeof createAuthService>
