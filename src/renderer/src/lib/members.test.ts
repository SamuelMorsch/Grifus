import { describe, it, expect } from 'vitest'
import { groupMembersByStatus, membersOfServer } from './members'
import type { Membership, User } from '../types/chat'

const users: User[] = [
  { id: 'a', name: 'Zé', status: 'online' },
  { id: 'b', name: 'Ana', status: 'online' },
  { id: 'c', name: 'Beto', status: 'offline' },
  { id: 'd', name: 'Carla', status: 'dnd' }
]

describe('membersOfServer', () => {
  it('devolve só os membros do servidor', () => {
    const memberships: Membership[] = [
      { serverId: 's1', userId: 'a' },
      { serverId: 's1', userId: 'c' },
      { serverId: 's2', userId: 'b' }
    ]

    expect(
      membersOfServer(users, memberships, 's1')
        .map((user) => user.id)
        .join(',')
    ).toBe('a,c')
  })

  it('devolve lista vazia para servidor sem membros', () => {
    expect(membersOfServer(users, [], 's1').length).toBe(0)
  })
})

describe('groupMembersByStatus', () => {
  it('agrupa na ordem online, ausente, não perturbe, offline', () => {
    const groups = groupMembersByStatus(users)

    expect(groups.map((group) => group.status).join(',')).toBe('online,dnd,offline')
  })

  it('ignora grupos vazios', () => {
    expect(groupMembersByStatus([users[0]]).length).toBe(1)
    expect(groupMembersByStatus([]).length).toBe(0)
  })

  it('ordena os nomes dentro do grupo', () => {
    const online = groupMembersByStatus(users)[0]

    expect(online.users.map((user) => user.name).join(',')).toBe('Ana,Zé')
  })

  it('usa os nomes em português para os grupos', () => {
    expect(groupMembersByStatus(users)[1].label).toBe('Não perturbe')
  })
})
