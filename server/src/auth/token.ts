import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

// Token de sessão: 32 bytes aleatórios. Quem faz login recebe o token; o banco guarda só o hash.
export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url')
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

// Compara dois textos sem revelar, pelo tempo de resposta, em que ponto eles diferem.
export function safeEqual(a: string, b: string): boolean {
  const left = createHash('sha256').update(a).digest()
  const right = createHash('sha256').update(b).digest()

  return timingSafeEqual(left, right)
}
