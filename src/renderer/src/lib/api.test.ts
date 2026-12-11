import { describe, it, expect } from 'vitest'
import { ApiError, createApiClient } from './api'

interface RecordedCall {
  url: string
  init?: RequestInit
}

function jsonResponse(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' }
  })
}

function createFakeFetch(respond: () => Response | Promise<Response>) {
  const calls: RecordedCall[] = []

  const fetchFunction = async (url: string, init?: RequestInit) => {
    calls.push({ url, init })

    return respond()
  }

  return { fetchFunction, calls }
}

describe('createApiClient', () => {
  it('login envia usuário e senha em JSON e devolve a resposta', async () => {
    const { fetchFunction, calls } = createFakeFetch(() =>
      jsonResponse(200, { token: 'tok', user: { id: '1', username: 'samuel' } })
    )
    const api = createApiClient('http://servidor:4000', fetchFunction)

    const result = await api.login({ username: 'samuel', password: 'senha' })

    expect(result.token).toBe('tok')
    expect(calls[0].url).toBe('http://servidor:4000/auth/login')
    expect(calls[0].init?.method).toBe('POST')
    expect(JSON.parse(String(calls[0].init?.body)).username).toBe('samuel')
    expect((calls[0].init?.headers as Record<string, string>)['Content-Type']).toBe(
      'application/json'
    )
  })

  it('register chama a rota de cadastro', async () => {
    const { fetchFunction, calls } = createFakeFetch(() =>
      jsonResponse(201, { token: 'tok', user: { id: '1', username: 'samuel' } })
    )

    await createApiClient('http://s', fetchFunction).register({
      username: 'samuel',
      password: 'uma-senha-forte-123',
      inviteCode: 'codigo'
    })

    expect(calls[0].url).toBe('http://s/auth/register')
  })

  it('me envia o token no cabeçalho e devolve o usuário', async () => {
    const { fetchFunction, calls } = createFakeFetch(() =>
      jsonResponse(200, { user: { id: '1', username: 'samuel' } })
    )

    const user = await createApiClient('http://s', fetchFunction).me('meu-token')

    expect(user.username).toBe('samuel')
    expect((calls[0].init?.headers as Record<string, string>).Authorization).toBe(
      'Bearer meu-token'
    )
  })

  it('logout aceita a resposta 204 sem conteúdo', async () => {
    const { fetchFunction, calls } = createFakeFetch(() => jsonResponse(204))

    await createApiClient('http://s', fetchFunction).logout('meu-token')

    expect(calls[0].url).toBe('http://s/auth/logout')
  })

  it('transforma o erro do servidor em ApiError com código e mensagem', async () => {
    const { fetchFunction } = createFakeFetch(() =>
      jsonResponse(401, {
        error: { code: 'invalid_credentials', message: 'Usuário ou senha incorretos.' }
      })
    )

    await expect(
      createApiClient('http://s', fetchFunction).login({ username: 'a', password: 'b' })
    ).rejects.toMatchObject({
      code: 'invalid_credentials',
      status: 401,
      message: 'Usuário ou senha incorretos.'
    })
  })

  it('devolve um erro genérico quando a resposta de erro não é do nosso servidor', async () => {
    const { fetchFunction } = createFakeFetch(() => new Response('Bad Gateway', { status: 502 }))

    await expect(createApiClient('http://s', fetchFunction).me('t')).rejects.toMatchObject({
      code: 'unexpected_error',
      status: 502
    })
  })

  it('avisa quando não consegue falar com o servidor', async () => {
    const fetchFunction = async () => {
      throw new TypeError('Failed to fetch')
    }

    await expect(createApiClient('http://s', fetchFunction).me('t')).rejects.toMatchObject({
      code: 'network_error',
      status: 0
    })
  })

  it('os erros são do tipo ApiError', async () => {
    const fetchFunction = async () => {
      throw new TypeError('Failed to fetch')
    }

    await expect(createApiClient('http://s', fetchFunction).me('t')).rejects.toBeInstanceOf(
      ApiError
    )
  })
})
