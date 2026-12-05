export type ChannelType = 'text' | 'voice'

export type UserStatus = 'online' | 'away' | 'dnd' | 'offline'

export interface User {
  id: string
  name: string
  status: UserStatus
}

export interface Server {
  id: string
  name: string
  imageUrl: string | null
}

// Indica que um usuário é membro de um servidor.
export interface Membership {
  serverId: string
  userId: string
}

export interface Channel {
  id: string
  serverId: string
  name: string
  type: ChannelType
}

export interface Message {
  id: string
  channelId: string
  authorId: string
  content: string
  createdAt: string
}

export interface ChatState {
  currentUserId: string
  users: User[]
  servers: Server[]
  memberships: Membership[]
  channels: Channel[]
  messages: Message[]
  selectedServerId: string
  selectedTextChannelId: string | null
  selectedVoiceChannelId: string | null
  isMicMuted: boolean
  isDeafened: boolean
}

// Item que o usuário está renomeando ou excluindo (servidor ou canal).
export interface ManagedItem {
  target: 'server' | 'channel'
  action: 'rename' | 'delete'
  id: string
  name: string
}
