import { create } from 'zustand'
import type { AuthResponse, LoginInput, PublicUser, RegisterInput } from '@grifus/shared'
import { ApiError } from '../lib/api'
import type { ApiClient } from '../lib/api'
import { DEFAULT_SERVER_URL, normalizeServerUrl } from '../lib/serverUrl'

// Onde o token de login fica guardado entre uma abertura e outra do app.
export interface TokenStorage {
  load(): Promise<string | null>
  save(token: string): Promise<void>
  clear(): Promise<void>
}

export interface ServerUrlStorage {
  load(): string | null
  save(url: string): void
}

export interface AuthDependencies {
  createApi: (baseUrl: string) => ApiClient
  tokenStorage: TokenStorage
  serverUrlStorage: ServerUrlStorage
}

export type AuthStatus = 'loading' | 'signed-out' | 'signed-in'

interface AuthState {
  status: AuthStatus
  user: PublicUser | null
  token: string | null
  serverUrl: string
  isSubmitting: boolean
  error: string | null
}

interface AuthActions {
  restoreSession: () => Promise<void>
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  // Devolve false (e mostra o erro) se o endereço digitado não for válido.
  setServerUrl: (input: string) => boolean
  clearError: () => void
}

export type AuthStore = AuthState & AuthActions

function messageOf(error: unknown): string {
  return error instanceof ApiError ? error.message : 'Algo deu errado. Tente novamente.'
}

// A "fábrica" recebe as dependências de fora, assim os testes usam versões falsas.
export function createAuthStore(dependencies: AuthDependencies) {
  const { createApi, tokenStorage, serverUrlStorage } = dependencies

  return create<AuthStore>()((set, get) => {
    async function authenticate(request: () => Promise<AuthResponse>): Promise<void> {
      set({ isSubmitting: true, error: null })

      try {
        const { token, user } = await request()

        // Não conseguir guardar o login não impede de usar o app agora.
        await tokenStorage.save(token).catch(() => undefined)

        set({ status: 'signed-in', user, token, isSubmitting: false })
      } catch (error) {
        set({ isSubmitting: false, error: messageOf(error) })
      }
    }

    return {
      status: 'loading',
      user: null,
      token: null,
      serverUrl: serverUrlStorage.load() ?? DEFAULT_SERVER_URL,
      isSubmitting: false,
      error: null,

      async restoreSession() {
        const token = await tokenStorage.load().catch(() => null)

        if (!token) {
          set({ status: 'signed-out' })
          return
        }

        try {
          const user = await createApi(get().serverUrl).me(token)

          set({ status: 'signed-in', user, token, error: null })
        } catch (error) {
          // Token recusado pelo servidor (expirou ou foi encerrado): esquece o login guardado.
          if (error instanceof ApiError && error.status === 401) {
            await tokenStorage.clear().catch(() => undefined)
            set({ status: 'signed-out' })
            return
          }

          // Servidor desligado ou sem conexão: mantém o token guardado para a próxima vez.
          set({ status: 'signed-out', error: messageOf(error) })
        }
      },

      login: (input) => authenticate(() => createApi(get().serverUrl).login(input)),

      register: (input) => authenticate(() => createApi(get().serverUrl).register(input)),

      async logout() {
        const { token, serverUrl } = get()

        // A tela de login aparece na hora; o resto é limpeza em segundo plano.
        set({ status: 'signed-out', user: null, token: null, error: null })

        await tokenStorage.clear().catch(() => undefined)

        if (token)
          await createApi(serverUrl)
            .logout(token)
            .catch(() => undefined)
      },

      setServerUrl(input) {
        const normalized = normalizeServerUrl(input)

        if (!normalized) {
          set({ error: 'O endereço do servidor não é válido. Exemplo: http://localhost:4000' })
          return false
        }

        serverUrlStorage.save(normalized)
        set({ serverUrl: normalized })

        return true
      },

      clearError() {
        set({ error: null })
      }
    }
  })
}
