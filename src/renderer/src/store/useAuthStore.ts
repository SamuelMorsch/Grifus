import { createApiClient } from '../lib/api'
import { createAuthStore } from './authStore'
import type { ServerUrlStorage, TokenStorage } from './authStore'

const SERVER_URL_KEY = 'grifus.serverUrl'

// No app Electron o token fica criptografado pelo Windows (via processo principal).
// No navegador (só usado em desenvolvimento) ele fica apenas na memória.
function createMemoryTokenStorage(): TokenStorage {
  let token: string | null = null

  return {
    load: async () => token,
    save: async (value) => {
      token = value
    },
    clear: async () => {
      token = null
    }
  }
}

const serverUrlStorage: ServerUrlStorage = {
  load() {
    try {
      return localStorage.getItem(SERVER_URL_KEY)
    } catch {
      return null
    }
  },
  save(url) {
    try {
      localStorage.setItem(SERVER_URL_KEY, url)
    } catch {
      // Sem armazenamento disponível: o endereço só vale até fechar o app.
    }
  }
}

export const useAuthStore = createAuthStore({
  createApi: (baseUrl) => createApiClient(baseUrl),
  tokenStorage: window.api?.session ?? createMemoryTokenStorage(),
  serverUrlStorage
})
