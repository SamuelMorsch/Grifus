import type {
  ApiErrorBody,
  AuthResponse,
  LoginInput,
  PublicUser,
  RegisterInput
} from '@grifus/shared'

// Erro de uma chamada ao servidor. status 0 = não foi possível nem falar com o servidor.
export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export interface ApiClient {
  register(input: RegisterInput): Promise<AuthResponse>
  login(input: LoginInput): Promise<AuthResponse>
  logout(token: string): Promise<void>
  me(token: string): Promise<PublicUser>
}

type FetchFunction = (input: string, init?: RequestInit) => Promise<Response>

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false

  const error = (value as { error: unknown }).error

  return (
    typeof error === 'object' &&
    error !== null &&
    typeof (error as { code?: unknown }).code === 'string' &&
    typeof (error as { message?: unknown }).message === 'string'
  )
}

export function createApiClient(
  baseUrl: string,
  fetchFunction: FetchFunction = (input, init) => fetch(input, init)
): ApiClient {
  async function request<T>(
    path: string,
    options: { method: 'GET' | 'POST'; body?: unknown; token?: string }
  ): Promise<T> {
    const headers: Record<string, string> = {}

    if (options.body !== undefined) headers['Content-Type'] = 'application/json'
    if (options.token) headers.Authorization = `Bearer ${options.token}`

    let response: Response

    try {
      response = await fetchFunction(`${baseUrl}${path}`, {
        method: options.method,
        headers,
        body: options.body === undefined ? undefined : JSON.stringify(options.body)
      })
    } catch {
      throw new ApiError(
        0,
        'network_error',
        'Não foi possível conectar ao servidor. Confira o endereço e a sua conexão.'
      )
    }

    if (!response.ok) {
      let body: unknown = null

      try {
        body = await response.json()
      } catch {
        // Resposta sem JSON: cai na mensagem genérica abaixo.
      }

      if (isApiErrorBody(body)) {
        throw new ApiError(response.status, body.error.code, body.error.message)
      }

      throw new ApiError(
        response.status,
        'unexpected_error',
        `O servidor respondeu com um erro inesperado (${response.status}).`
      )
    }

    if (response.status === 204) return undefined as T

    return (await response.json()) as T
  }

  return {
    register: (input) => request<AuthResponse>('/auth/register', { method: 'POST', body: input }),
    login: (input) => request<AuthResponse>('/auth/login', { method: 'POST', body: input }),
    logout: (token) => request<void>('/auth/logout', { method: 'POST', token }),
    me: async (token) => (await request<{ user: PublicUser }>('/me', { method: 'GET', token })).user
  }
}
