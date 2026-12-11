import { describe, it, expect } from 'vitest'
import { createInitialState, identifyCurrentUser, resetState, sendMessage } from './chatState'

describe('identifyCurrentUser', () => {
  it('troca o usuário de exemplo pela pessoa que fez login', () => {
    const state = identifyCurrentUser(createInitialState(), {
      id: 'abc-123',
      username: 'maria_dev'
    })

    expect(state.currentUserId).toBe('abc-123')
    expect(state.users.find((user) => user.id === 'abc-123')?.name).toBe('maria_dev')
    expect(state.users.some((user) => user.id === 'user-samuel')).toBe(false)
    expect(state.users.length).toBe(5)
  })

  it('mantém o status e as ligações do usuário trocado', () => {
    const state = identifyCurrentUser(createInitialState(), {
      id: 'abc-123',
      username: 'maria_dev'
    })

    expect(state.users.find((user) => user.id === 'abc-123')?.status).toBe('online')
    expect(state.memberships.filter((m) => m.userId === 'abc-123').length).toBe(3)
    expect(state.memberships.some((m) => m.userId === 'user-samuel')).toBe(false)
  })

  it('as mensagens antigas passam a ser da nova pessoa e as dos outros continuam iguais', () => {
    const state = identifyCurrentUser(createInitialState(), {
      id: 'abc-123',
      username: 'maria_dev'
    })

    expect(state.messages.find((message) => message.id === 'message-1')?.authorId).toBe('abc-123')
    expect(state.messages.find((message) => message.id === 'message-2')?.authorId).toBe('user-joao')
  })

  it('novas mensagens saem em nome da pessoa logada', () => {
    const identified = identifyCurrentUser(createInitialState(), {
      id: 'abc-123',
      username: 'maria_dev'
    })
    const state = sendMessage(identified, 'olá')

    expect(state.messages[state.messages.length - 1].authorId).toBe('abc-123')
  })

  it('chamar de novo com o mesmo usuário só atualiza o nome', () => {
    const first = identifyCurrentUser(createInitialState(), {
      id: 'abc-123',
      username: 'maria_dev'
    })
    const second = identifyCurrentUser(first, { id: 'abc-123', username: 'maria_nova' })

    expect(second.currentUserId).toBe('abc-123')
    expect(second.users.find((user) => user.id === 'abc-123')?.name).toBe('maria_nova')
    expect(second.users.length).toBe(5)
  })
})

describe('resetState', () => {
  it('volta ao estado inicial', () => {
    const changed = sendMessage(createInitialState(), 'mensagem nova')

    expect(changed.messages.length).toBe(3)
    expect(resetState().messages.length).toBe(2)
    expect(resetState().currentUserId).toBe('user-samuel')
  })
})
