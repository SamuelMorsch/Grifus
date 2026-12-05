import { describe, it, expect } from 'vitest'
import {
  createInitialState,
  createServer,
  deleteServer,
  isMicEffectivelyMuted,
  setUserStatus,
  toggleDeafen,
  toggleMic
} from './chatState'
import { membersOfServer } from '../lib/members'

describe('membros dos servidores', () => {
  it('o estado inicial tem membros em cada servidor', () => {
    const state = createInitialState()

    expect(membersOfServer(state.users, state.memberships, 'server-geral').length).toBe(5)
    expect(membersOfServer(state.users, state.memberships, 'server-games').length).toBe(3)
  })

  it('quem cria um servidor entra nele como membro', () => {
    const state = createServer(createInitialState(), 'Estudos')
    const members = membersOfServer(state.users, state.memberships, state.selectedServerId)

    expect(members.map((user) => user.id).join(',')).toBe('user-samuel')
  })

  it('excluir um servidor remove os membros dele', () => {
    const state = deleteServer(createInitialState(), 'server-games')

    expect(state.memberships.some((membership) => membership.serverId === 'server-games')).toBe(
      false
    )
    expect(membersOfServer(state.users, state.memberships, 'server-geral').length).toBe(5)
  })
})

describe('setUserStatus', () => {
  it('muda o status do usuário', () => {
    const state = setUserStatus(createInitialState(), 'user-samuel', 'dnd')

    expect(state.users.find((user) => user.id === 'user-samuel')?.status).toBe('dnd')
  })

  it('ignora usuário inexistente, status inválido e status igual', () => {
    const initial = createInitialState()

    expect(setUserStatus(initial, 'ninguem', 'away')).toBe(initial)
    expect(setUserStatus(initial, 'user-samuel', 'invisivel' as 'away')).toBe(initial)
    expect(setUserStatus(initial, 'user-samuel', 'online')).toBe(initial)
  })
})

describe('microfone e áudio', () => {
  it('liga e desliga o microfone', () => {
    const muted = toggleMic(createInitialState())

    expect(muted.isMicMuted).toBe(true)
    expect(toggleMic(muted).isMicMuted).toBe(false)
  })

  it('desativar o áudio também deixa o microfone mudo', () => {
    const state = toggleDeafen(createInitialState())

    expect(state.isDeafened).toBe(true)
    expect(isMicEffectivelyMuted(state)).toBe(true)
  })

  it('reativar o áudio devolve o microfone ao estado anterior', () => {
    const state = toggleDeafen(toggleDeafen(createInitialState()))

    expect(state.isDeafened).toBe(false)
    expect(isMicEffectivelyMuted(state)).toBe(false)
  })

  it('ligar o microfone com o áudio desativado reativa os dois', () => {
    const state = toggleMic(toggleDeafen(createInitialState()))

    expect(state.isDeafened).toBe(false)
    expect(state.isMicMuted).toBe(false)
  })

  it('mantém o microfone mudo ao reativar o áudio se já estava mudo', () => {
    const state = toggleDeafen(toggleDeafen(toggleMic(createInitialState())))

    expect(state.isMicMuted).toBe(true)
    expect(isMicEffectivelyMuted(state)).toBe(true)
  })
})
