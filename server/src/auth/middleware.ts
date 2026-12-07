import type { RequestHandler, Response } from 'express'
import type { PublicUser } from '@grifus/shared'
import { AppError } from '../errors'
import type { AuthService } from './service'

// Lê o token do cabeçalho "Authorization: Bearer <token>".
export function readBearerToken(header: string | undefined): string | null {
  if (!header) return null

  const [scheme, token] = header.split(' ')

  if (scheme?.toLowerCase() !== 'bearer' || !token) return null

  return token
}

// Barra quem não está logado e guarda o usuário e o token na resposta para as próximas funções.
export function requireAuth(auth: AuthService): RequestHandler {
  return async (req, res, next) => {
    const token = readBearerToken(req.headers.authorization)
    const user = token ? await auth.authenticate(token) : null

    if (!token || !user) {
      next(new AppError(401, 'unauthorized', 'Faça login para continuar.'))
      return
    }

    res.locals.user = user
    res.locals.token = token

    next()
  }
}

export function getAuthenticatedUser(res: Response): PublicUser {
  return res.locals.user as PublicUser
}

export function getSessionToken(res: Response): string {
  return res.locals.token as string
}
