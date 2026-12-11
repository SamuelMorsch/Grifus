import { describe, it, expect } from 'vitest'
import { ApiError } from '../lib/api'
import type { ApiClient } from '../lib/api'
import { createAuthStore } from './authStore'
import type { TokenStorage } from './authStore'

const samuel = { id: 'u1', username: 'samuel' }

interface FakeOptions {
  storedToken?: string | null
  savedUrl?: string | null
  me?: () => Promise<typeof samuel>
  login?: () => Promise<{ token: string; user: typeof samuel }>
  register?: () => Promise<{ token: string; user: typeof samuel }>
  logout?: () => Promise<void>
}

function createFakes(options: FakeOptions = {}) {
  const state = { token: options.storedToken ?? null, savedUrl: options.savedUrl ?? null }
  const calls = {
    apiUrls: [] as string[],
    logoutTokens: [] as string[],
    savedTokens: [] as string[]
  }

  const tokenStorage: TokenStorage = {
    load: async () => state.token,
    save: async (token) => {
      state.token = token
      calls.savedTokens.push(token)
    },
    clear: async () => {
      state.token = null
    }
  }

  const api: ApiClient = {
    register: options.register ?? (async () => ({ token: 'novo-token', user: samuel })),
    login: options.login ?? (async () => ({ token: 'token-do-login', user: samuel })),
    logout: async (token) => {
      calls.logoutTokens.push(token)
      await options.logout?.()
    },
    me: options.me ?? (async () => samuel)
  }

  const store = createAuthStore({
    createApi: (baseUrl) => {
      calls.apiUrls.push(baseUrl)

      return api
    },
    tokenStorage,
    serverUrlStorage: {
      load: () => state.savedUrl,
      save: (url) => {
        state.savedUrl = url
      }
    }
  })

  return { store, state, calls }
}

const networkError = () =>
  new ApiError(0, 'network_error', 'Não foi possível conectar ao servidor.')

describe('restoreSession', () => {
  it('sem token guardado, mostra a tela de login', async () => {
    const { store } = createFakes()

    await store.getState().restoreSession()

    expect(store.getState().status).toBe('signed-out')
  })

  it('com token válido, entra direto', async () => {
    const { store } = createFakes({ storedToken: 'token-guardado' })

    await store.getState().restoreSession()

    expect(store.getState().status).toBe('signed-in')
    expect(store.getState().user?.username).toBe('samuel')
    expect(store.getState().token).toBe('token-guardado')
  })

  it('com token recusado pelo servidor, esquece o login guardado', async () => {
    const { store, state } = createFakes({
      storedToken: 'token-velho',
      me: async () => {
        throw new ApiError(401, 'unauthorized', 'Faça login para continuar.')
      }
    })

    await store.getState().restoreSession()

    expect(store.getState().status).toBe('signed-out')
    expect(state.token).toBeNull()
  })

  it('com o servidor desligado, mantém o token guardado e avisa', async () => {
    const { store, state } = createFakes({
      storedToken: 'token-guardado',
      me: async () => {
        throw networkError()
      }
    })

    await store.getState().restoreSession()

    expect(store.getState().status).toBe('signed-out')
    expect(state.token).toBe('token-guardado')
    expect(store.getState().error).toBe('Não foi possível conectar ao servidor.')
  })
})

describe('login e register', () => {
  it('login bem-sucedido entra e guarda o token', async () => {
    const { store, state } = createFakes()

    await store.getState().login({ username: 'samuel', password: 'uma-senha-forte-123' })

    expect(store.getState().status).toBe('signed-in')
    expect(store.getState().user?.username).toBe('samuel')
    expect(store.getState().isSubmitting).toBe(false)
    expect(state.token).toBe('token-do-login')
  })

  it('login com erro mostra a mensagem do servidor e não guarda nada', async () => {
    const { store, state } = createFakes({
      login: async () => {
        throw new ApiError(401, 'invalid_credentials', 'Usuário ou senha incorretos.')
      }
    })

    await store.getState().login({ username: 'samuel', password: 'errada' })

    expect(store.getState().status === 'signed-in').toBe(false)
    expect(store.getState().error).toBe('Usuário ou senha incorretos.')
    expect(store.getState().isSubmitting).toBe(false)
    expect(state.token).toBeNull()
  })

  it('erros inesperados viram uma mensagem genérica', async () => {
    const { store } = createFakes({
      login: async () => {
        throw new Error('algo interno')
      }
    })

    await store.getState().login({ username: 'samuel', password: 'x' })

    expect(store.getState().error).toBe('Algo deu errado. Tente novamente.')
  })

  it('cadastro bem-sucedido já entra no app', async () => {
    const { store } = createFakes()

    await store.getState().register({
      username: 'samuel',
      password: 'uma-senha-forte-123',
      inviteCode: 'codigo'
    })

    expect(store.getState().status).toBe('signed-in')
  })

  it('entrar continua funcionando se não for possível guardar o token', async () => {
    const failingStore = createAuthStore({
      createApi: () => ({
        register: async () => ({ token: 't', user: samuel }),
        login: async () => ({ token: 't', user: samuel }),
        logout: async () => undefined,
        me: async () => samuel
      }),
      tokenStorage: {
        load: async () => null,
        save: async () => {
          throw new Error('sem criptografia')
        },
        clear: async () => undefined
      },
      serverUrlStorage: { load: () => null, save: () => undefined }
    })

    await failingStore.getState().login({ username: 'samuel', password: 'x' })

    expect(failingStore.getState().status).toBe('signed-in')
  })

  it('usa o endereço do servidor escolhido', async () => {
    const { store, calls } = createFakes()

    store.getState().setServerUrl('meu-pc.rede.ts.net:4000')
    await store.getState().login({ username: 'samuel', password: 'x' })

    expect(calls.apiUrls[calls.apiUrls.length - 1]).toBe('http://meu-pc.rede.ts.net:4000')
  })
})

describe('logout', () => {
  it('volta para a tela de login, esquece o token e avisa o servidor', async () => {
    const { store, state, calls } = createFakes()

    await store.getState().login({ username: 'samuel', password: 'x' })
    await store.getState().logout()

    expect(store.getState().status).toBe('signed-out')
    expect(store.getState().user).toBeNull()
    expect(store.getState().token).toBeNull()
    expect(state.token).toBeNull()
    expect(calls.logoutTokens.join(',')).toBe('token-do-login')
  })

  it('sai mesmo se o servidor estiver fora do ar', async () => {
    const { store, state } = createFakes({
      logout: async () => {
        throw networkError()
      }
    })

    await store.getState().login({ username: 'samuel', password: 'x' })
    await store.getState().logout()

    expect(store.getState().status).toBe('signed-out')
    expect(state.token).toBeNull()
  })
})

describe('setServerUrl', () => {
  it('guarda o endereço limpo', () => {
    const { store, state } = createFakes()

    expect(store.getState().setServerUrl('  http://localhost:4000/ ')).toBe(true)
    expect(store.getState().serverUrl).toBe('http://localhost:4000')
    expect(state.savedUrl).toBe('http://localhost:4000')
  })

  it('recusa endereço inválido e mostra o erro', () => {
    const { store } = createFakes()

    expect(store.getState().setServerUrl('ftp://x')).toBe(false)
    expect(store.getState().error === null).toBe(false)
  })

  it('começa com o endereço guardado ou com o padrão', () => {
    expect(createFakes({ savedUrl: 'http://outro:4000' }).store.getState().serverUrl).toBe(
      'http://outro:4000'
    )
    expect(createFakes().store.getState().serverUrl).toBe('http://localhost:4000')
  })

  it('clearError limpa a mensagem', () => {
    const { store } = createFakes()

    store.getState().setServerUrl('ftp://x')
    store.getState().clearError()

    expect(store.getState().error).toBeNull()
  })
})
