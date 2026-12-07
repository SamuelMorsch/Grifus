import { Router } from 'express'
import type { ZodError } from 'zod'
import { loginSchema, registerSchema } from '@grifus/shared'
import { AppError } from '../errors'
import { getSessionToken, requireAuth } from './middleware'
import type { AuthService } from './service'

function validationError(error: ZodError): AppError {
  return new AppError(400, 'validation_error', error.issues[0]?.message ?? 'Dados inválidos.')
}

export function createAuthRouter(auth: AuthService): Router {
  const router = Router()

  router.post('/register', async (req, res) => {
    const parsed = registerSchema.safeParse(req.body)

    if (!parsed.success) throw validationError(parsed.error)

    res.status(201).json(await auth.register(parsed.data))
  })

  router.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body)

    if (!parsed.success) throw validationError(parsed.error)

    res.json(await auth.login(parsed.data))
  })

  router.post('/logout', requireAuth(auth), async (_req, res) => {
    await auth.logout(getSessionToken(res))

    res.status(204).end()
  })

  return router
}
