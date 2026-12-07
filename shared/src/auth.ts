import { z } from 'zod'

// Regras de cadastro e login, usadas tanto pelo servidor quanto pelo aplicativo.

export const usernameSchema = z
  .string()
  .trim()
  .min(3, 'O nome de usuário precisa ter pelo menos 3 caracteres.')
  .max(32, 'O nome de usuário pode ter no máximo 32 caracteres.')
  .regex(/^[a-zA-Z0-9_.]+$/, 'Use apenas letras, números, ponto e sublinhado.')

export const passwordSchema = z
  .string()
  .min(10, 'A senha precisa ter pelo menos 10 caracteres.')
  .max(128, 'A senha pode ter no máximo 128 caracteres.')

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
  inviteCode: z
    .string()
    .trim()
    .min(1, 'Informe o código de convite.')
    .max(100, 'Código de convite inválido.')
})

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, 'Informe o nome de usuário.')
    .max(32, 'Usuário ou senha incorretos.'),
  password: z.string().min(1, 'Informe a senha.').max(128, 'Usuário ou senha incorretos.')
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>

// O que o servidor devolve sobre um usuário (nunca inclui a senha).
export interface PublicUser {
  id: string
  username: string
}

export interface AuthResponse {
  token: string
  user: PublicUser
}

export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
}
