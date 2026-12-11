import './AuthScreen.css'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { loginSchema, registerSchema } from '@grifus/shared'
import { useAuthStore } from '../../store/useAuthStore'

type Mode = 'login' | 'register'

function AuthScreen() {
  const serverUrl = useAuthStore((state) => state.serverUrl)
  const isSubmitting = useAuthStore((state) => state.isSubmitting)
  const storeError = useAuthStore((state) => state.error)
  const login = useAuthStore((state) => state.login)
  const register = useAuthStore((state) => state.register)
  const setServerUrl = useAuthStore((state) => state.setServerUrl)
  const clearError = useAuthStore((state) => state.clearError)

  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [serverInput, setServerInput] = useState(serverUrl)
  const [formError, setFormError] = useState<string | null>(null)

  const isRegister = mode === 'register'
  const error = formError ?? storeError

  function changeMode(next: Mode) {
    setMode(next)
    setFormError(null)
    clearError()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    clearError()

    // Se o endereço for inválido, o próprio store mostra o erro.
    if (!setServerUrl(serverInput)) return

    if (isRegister) {
      const parsed = registerSchema.safeParse({ username, password, inviteCode })

      if (!parsed.success) {
        setFormError(parsed.error.issues[0]?.message ?? 'Confira os dados informados.')
        return
      }

      await register(parsed.data)
      return
    }

    const parsed = loginSchema.safeParse({ username, password })

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Confira os dados informados.')
      return
    }

    await login(parsed.data)
  }

  return (
    <main className="auth-screen">
      <div className="auth-card">
        <h1 className="auth-brand">Grifus</h1>
        <p className="auth-subtitle">
          {isRegister
            ? 'Crie sua conta para entrar no servidor.'
            : 'Entre para conversar com seus amigos.'}
        </p>

        <div className="auth-tabs" role="tablist" aria-label="Entrar ou criar conta">
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={isRegister ? 'auth-tab' : 'auth-tab active'}
            onClick={() => changeMode('login')}
          >
            Entrar
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={isRegister ? 'auth-tab active' : 'auth-tab'}
            onClick={() => changeMode('register')}
          >
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field-label" htmlFor="auth-username">
              Nome de usuário
            </label>

            <input
              id="auth-username"
              className="field-input"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
              maxLength={32}
              autoFocus
            />
          </div>

          <div className="field">
            <label className="field-label" htmlFor="auth-password">
              Senha
            </label>

            <input
              id="auth-password"
              className="field-input"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              maxLength={128}
            />

            {isRegister && <p className="auth-hint">Use pelo menos 10 caracteres.</p>}
          </div>

          {isRegister && (
            <div className="field">
              <label className="field-label" htmlFor="auth-invite">
                Código de convite
              </label>

              <input
                id="auth-invite"
                className="field-input"
                value={inviteCode}
                onChange={(event) => setInviteCode(event.target.value)}
                autoComplete="off"
                maxLength={100}
              />

              <p className="auth-hint">Quem hospeda o servidor passa este código para você.</p>
            </div>
          )}

          <details className="auth-server">
            <summary>Servidor</summary>

            <div className="field">
              <label className="field-label" htmlFor="auth-server">
                Endereço do servidor
              </label>

              <input
                id="auth-server"
                className="field-input"
                value={serverInput}
                onChange={(event) => setServerInput(event.target.value)}
                autoComplete="off"
                spellCheck={false}
              />

              <p className="auth-hint">Use o endereço que quem hospeda o servidor informou.</p>
            </div>
          </details>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary auth-submit" disabled={isSubmitting}>
            {isSubmitting ? 'Aguarde...' : isRegister ? 'Criar conta' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default AuthScreen
