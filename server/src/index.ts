import { createApp } from './app'
import { createAuthRepository } from './auth/repository'
import { createAuthService } from './auth/service'
import { loadConfig } from './config'
import { createPool } from './db'

try {
  process.loadEnvFile()
} catch {
  // Sem arquivo .env: usa as variáveis do sistema.
}

const config = loadConfig()
const pool = createPool(config.DATABASE_URL)

const auth = createAuthService(createAuthRepository(pool), {
  registrationCode: config.REGISTRATION_CODE ?? null,
  sessionDays: config.SESSION_DAYS
})

createApp(auth, { corsOrigins: config.CORS_ORIGINS }).listen(config.PORT, config.HOST, () => {
  console.log(`Servidor do Grifus em http://${config.HOST}:${config.PORT}`)

  if (config.REGISTRATION_CODE === undefined) {
    console.log('Atenção: REGISTRATION_CODE não está definido, então o cadastro está fechado.')
  }
})
