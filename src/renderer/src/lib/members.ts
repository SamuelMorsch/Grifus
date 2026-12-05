import type { Membership, User, UserStatus } from '../types/chat'

export const STATUS_ORDER: UserStatus[] = ['online', 'away', 'dnd', 'offline']

export const STATUS_LABELS: Record<UserStatus, string> = {
  online: 'Online',
  away: 'Ausente',
  dnd: 'Não perturbe',
  offline: 'Offline'
}

export interface MemberGroup {
  status: UserStatus
  label: string
  users: User[]
}

// Usuários que são membros de um servidor.
export function membersOfServer(
  users: User[],
  memberships: Membership[],
  serverId: string
): User[] {
  const memberIds = new Set(
    memberships.filter((membership) => membership.serverId === serverId).map((m) => m.userId)
  )

  return users.filter((user) => memberIds.has(user.id))
}

// Agrupa por status, na ordem da lista, ignorando grupos vazios e ordenando por nome.
export function groupMembersByStatus(members: User[]): MemberGroup[] {
  return STATUS_ORDER.map((status) => ({
    status,
    label: STATUS_LABELS[status],
    users: members
      .filter((user) => user.status === status)
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  })).filter((group) => group.users.length > 0)
}
