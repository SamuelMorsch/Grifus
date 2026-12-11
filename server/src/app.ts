import cors from 'cors'
import express from 'express'
import type { ErrorRequestHandler, RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'
import { AppError } from './errors'
import { isOriginAllowed } from './cors'
import { getAuthenticatedUser, requireAuth } from './auth/middleware'
import { createAuthRouter } from './auth/routes'
import type { AuthService } from './auth/service'

function bodyParserErrorType(error: unknown): string | null {
  if (
    typeof error === 'object' &&
    error !== null &&
    'type' in error &&
    typeof error.type === 'string'
  ) {
    return error.type
  }

  return null
}

// Transforma qualquer erro numa resposta no formato { error: { code, message } }.
// O Express só reconhece tratadores de erro com 4 parâmetros, por isso o "next" fica na lista.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof AppError) {
    res.status(error.status).json({ error: { code: error.code, message: error.message } })
    return
  }

  const bodyErrorType = bodyParserErrorType(error)

  if (bodyErrorType === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'invalid_json', message: 'O corpo da requisição não é um JSON válido.' }
    })
    return
  }

  if (bodyErrorType === 'entity.too.large') {
    res
      .status(413)
      .json({ error: { code: 'payload_too_large', message: 'A requisição é grande demais.' } })
    return
  }

  console.error(error)

  res.status(500).json({ error: { code: 'internal_error', message: 'Erro interno do servidor.' } })
}

const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'not_found', 'Rota não encontrada.'))
}

export interface AppOptions {
  corsOrigins: string[]
}

export function createApp(auth: AuthService, options: AppOptions) {
  const app = express()

  app.disable('x-powered-by')

  // Permite que o aplicativo (que roda em outra "origem") converse com este servidor.
  app.use(
    cors({
      origin: (origin, callback) => callback(null, isOriginAllowed(origin, options.corsOrigins)),
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600
    })
  )

  app.use(express.json({ limit: '10kb' }))

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  // Limita tentativas de login e cadastro para dificultar adivinhação de senhas.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'too_many_requests',
        message: 'Muitas tentativas. Tente de novo em alguns minutos.'
      }
    }
  })

  app.use('/auth/login', authLimiter)
  app.use('/auth/register', authLimiter)
  app.use('/auth', createAuthRouter(auth))

  app.get('/me', requireAuth(auth), (_req, res) => {
    res.json({ user: getAuthenticatedUser(res) })
  })

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
