import { z } from 'zod'

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  // Código que os amigos informam para criar conta. Sem ele, o cadastro fica fechado.
  REGISTRATION_CODE: z.string().min(8).optional(),
  SESSION_DAYS: z.coerce.number().int().min(1).max(365).default(30),
  // Endereços de onde o app pode falar com o servidor, separados por vírgula.
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173,http://127.0.0.1:5173')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter((origin) => origin.length > 0)
    )
})

export type Config = z.infer<typeof envSchema>

export function loadConfig(env: Record<string, string | undefined> = process.env): Config {
  const result = envSchema.safeParse(env)

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')

    throw new Error(`Configuração inválida no .env:\n${details}`)
  }

  return result.data
}
