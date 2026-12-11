import type { Channel, ChannelType, ChatState, Message, Server, UserStatus } from '../types/chat'

const newId = (): string => crypto.randomUUID()

export function createInitialState(): ChatState {
  return {
    currentUserId: 'user-samuel',
    users: [
      { id: 'user-samuel', name: 'Samuel', status: 'online' },
      { id: 'user-joao', name: 'João', status: 'away' },
      { id: 'user-maria', name: 'Maria', status: 'dnd' },
      { id: 'user-pedro', name: 'Pedro', status: 'offline' },
      { id: 'user-ana', name: 'Ana', status: 'online' }
    ],
    servers: [
      { id: 'server-geral', name: 'Geral', imageUrl: null },
      { id: 'server-games', name: 'Games', imageUrl: null },
      { id: 'server-programacao', name: 'Programação', imageUrl: null }
    ],
    memberships: [
      { serverId: 'server-geral', userId: 'user-samuel' },
      { serverId: 'server-geral', userId: 'user-joao' },
      { serverId: 'server-geral', userId: 'user-maria' },
      { serverId: 'server-geral', userId: 'user-pedro' },
      { serverId: 'server-geral', userId: 'user-ana' },
      { serverId: 'server-games', userId: 'user-samuel' },
      { serverId: 'server-games', userId: 'user-joao' },
      { serverId: 'server-games', userId: 'user-pedro' },
      { serverId: 'server-programacao', userId: 'user-samuel' },
      { serverId: 'server-programacao', userId: 'user-ana' },
      { serverId: 'server-programacao', userId: 'user-maria' }
    ],
    channels: [
      { id: 'channel-geral-geral', serverId: 'server-geral', name: 'geral', type: 'text' },
      { id: 'channel-geral-ajuda', serverId: 'server-geral', name: 'ajuda', type: 'text' },
      { id: 'channel-geral-voz', serverId: 'server-geral', name: 'voz', type: 'voice' },
      { id: 'channel-games-geral', serverId: 'server-games', name: 'geral', type: 'text' },
      { id: 'channel-games-voz', serverId: 'server-games', name: 'voz', type: 'voice' },
      {
        id: 'channel-programacao-geral',
        serverId: 'server-programacao',
        name: 'geral',
        type: 'text'
      },
      { id: 'channel-programacao-voz', serverId: 'server-programacao', name: 'voz', type: 'voice' }
    ],
    messages: [
      {
        id: 'message-1',
        channelId: 'channel-geral-geral',
        authorId: 'user-samuel',
        content: 'Oi, tudo bem?',
        createdAt: '2026-11-12T12:00:00.000Z'
      },
      {
        id: 'message-2',
        channelId: 'channel-geral-geral',
        authorId: 'user-joao',
        content: 'Estou bem e você?',
        createdAt: '2026-11-12T12:01:00.000Z'
      }
    ],
    selectedServerId: 'server-geral',
    selectedTextChannelId: 'channel-geral-geral',
    selectedVoiceChannelId: 'channel-geral-voz',
    isMicMuted: false,
    isDeafened: false
  }
}

function firstChannelOfType(
  channels: Channel[],
  serverId: string,
  type: ChannelType
): Channel | null {
  return channels.find((channel) => channel.serverId === serverId && channel.type === type) ?? null
}

function selectionForServer(
  channels: Channel[],
  serverId: string
): Pick<ChatState, 'selectedServerId' | 'selectedTextChannelId' | 'selectedVoiceChannelId'> {
  return {
    selectedServerId: serverId,
    selectedTextChannelId: firstChannelOfType(channels, serverId, 'text')?.id ?? null,
    selectedVoiceChannelId: firstChannelOfType(channels, serverId, 'voice')?.id ?? null
  }
}

export function selectServer(state: ChatState, serverId: string): ChatState {
  if (!state.servers.some((server) => server.id === serverId)) return state

  return { ...state, ...selectionForServer(state.channels, serverId) }
}

export function selectTextChannel(state: ChatState, channelId: string): ChatState {
  const channel = state.channels.find((item) => item.id === channelId)

  if (!channel || channel.type !== 'text') return state

  return { ...state, selectedTextChannelId: channelId }
}

export function selectVoiceChannel(state: ChatState, channelId: string): ChatState {
  const channel = state.channels.find((item) => item.id === channelId)

  if (!channel || channel.type !== 'voice') return state

  return { ...state, selectedVoiceChannelId: channelId }
}

export function createServer(state: ChatState, name: string): ChatState {
  const trimmedName = name.trim()

  if (!trimmedName) return state

  const server: Server = { id: newId(), name: trimmedName, imageUrl: null }

  const channels: Channel[] = [
    ...state.channels,
    { id: newId(), serverId: server.id, name: 'geral', type: 'text' },
    { id: newId(), serverId: server.id, name: 'voz', type: 'voice' }
  ]

  return {
    ...state,
    servers: [...state.servers, server],
    // Quem cria o servidor já entra nele como membro.
    memberships: [...state.memberships, { serverId: server.id, userId: state.currentUserId }],
    channels,
    ...selectionForServer(channels, server.id)
  }
}

export function renameServer(state: ChatState, serverId: string, name: string): ChatState {
  const trimmedName = name.trim()

  if (!trimmedName) return state

  return {
    ...state,
    servers: state.servers.map((server) =>
      server.id === serverId ? { ...server, name: trimmedName } : server
    )
  }
}

export function deleteServer(state: ChatState, serverId: string): ChatState {
  // Nunca permite ficar sem servidores.
  if (state.servers.length <= 1) return state
  if (!state.servers.some((server) => server.id === serverId)) return state

  const servers = state.servers.filter((server) => server.id !== serverId)
  const removedChannelIds = new Set(
    state.channels.filter((channel) => channel.serverId === serverId).map((channel) => channel.id)
  )
  const channels = state.channels.filter((channel) => channel.serverId !== serverId)
  const messages = state.messages.filter((message) => !removedChannelIds.has(message.channelId))
  const memberships = state.memberships.filter((membership) => membership.serverId !== serverId)

  const next = { ...state, servers, memberships, channels, messages }

  if (state.selectedServerId !== serverId) return next

  return { ...next, ...selectionForServer(channels, servers[0].id) }
}

export function createChannel(state: ChatState, name: string, type: ChannelType): ChatState {
  const trimmedName = name.trim()

  if (!trimmedName) return state
  if (type !== 'text' && type !== 'voice') return state
  if (!state.servers.some((server) => server.id === state.selectedServerId)) return state

  const channel: Channel = {
    id: newId(),
    serverId: state.selectedServerId,
    name: trimmedName,
    type
  }

  const next = { ...state, channels: [...state.channels, channel] }

  return type === 'text'
    ? { ...next, selectedTextChannelId: channel.id }
    : { ...next, selectedVoiceChannelId: channel.id }
}

export function renameChannel(state: ChatState, channelId: string, name: string): ChatState {
  const trimmedName = name.trim()

  if (!trimmedName) return state

  return {
    ...state,
    channels: state.channels.map((channel) =>
      channel.id === channelId ? { ...channel, name: trimmedName } : channel
    )
  }
}

export function deleteChannel(state: ChatState, channelId: string): ChatState {
  const channel = state.channels.find((item) => item.id === channelId)

  if (!channel) return state

  // Todo servidor precisa manter pelo menos um canal de texto.
  if (channel.type === 'text') {
    const textChannelsInServer = state.channels.filter(
      (item) => item.serverId === channel.serverId && item.type === 'text'
    )

    if (textChannelsInServer.length <= 1) return state
  }

  const channels = state.channels.filter((item) => item.id !== channelId)
  const messages = state.messages.filter((message) => message.channelId !== channelId)
  const next = { ...state, channels, messages }

  if (channel.type === 'text' && state.selectedTextChannelId === channelId) {
    return {
      ...next,
      selectedTextChannelId: firstChannelOfType(channels, channel.serverId, 'text')?.id ?? null
    }
  }

  if (channel.type === 'voice' && state.selectedVoiceChannelId === channelId) {
    return {
      ...next,
      selectedVoiceChannelId: firstChannelOfType(channels, channel.serverId, 'voice')?.id ?? null
    }
  }

  return next
}

export function sendMessage(state: ChatState, content: string): ChatState {
  const trimmedContent = content.trim()

  if (!trimmedContent || !state.selectedTextChannelId) return state

  const message: Message = {
    id: newId(),
    channelId: state.selectedTextChannelId,
    authorId: state.currentUserId,
    content: trimmedContent,
    createdAt: new Date().toISOString()
  }

  return { ...state, messages: [...state.messages, message] }
}

const USER_STATUSES: UserStatus[] = ['online', 'away', 'dnd', 'offline']

export function setUserStatus(state: ChatState, userId: string, status: UserStatus): ChatState {
  if (!USER_STATUSES.includes(status)) return state

  const user = state.users.find((item) => item.id === userId)

  if (!user || user.status === status) return state

  return {
    ...state,
    users: state.users.map((item) => (item.id === userId ? { ...item, status } : item))
  }
}

// Quem está com o áudio desativado também fica sem microfone.
export function isMicEffectivelyMuted(state: ChatState): boolean {
  return state.isMicMuted || state.isDeafened
}

export function toggleMic(state: ChatState): ChatState {
  // Ao tentar ligar o microfone com o áudio desativado, os dois voltam a funcionar.
  if (state.isDeafened) return { ...state, isDeafened: false, isMicMuted: false }

  return { ...state, isMicMuted: !state.isMicMuted }
}

export function toggleDeafen(state: ChatState): ChatState {
  return { ...state, isDeafened: !state.isDeafened }
}

// Enquanto os dados ainda são de exemplo, o usuário "de mentirinha" vira a pessoa que fez login.
// Quando o servidor passar a fornecer os dados de verdade, esta função deixa de ser necessária.
export function identifyCurrentUser(
  state: ChatState,
  user: { id: string; username: string }
): ChatState {
  const previousId = state.currentUserId

  if (previousId === user.id) {
    return {
      ...state,
      users: state.users.map((item) =>
        item.id === user.id ? { ...item, name: user.username } : item
      )
    }
  }

  const swap = (id: string) => (id === previousId ? user.id : id)

  return {
    ...state,
    currentUserId: user.id,
    users: state.users.map((item) =>
      item.id === previousId ? { ...item, id: user.id, name: user.username } : item
    ),
    memberships: state.memberships.map((membership) => ({
      ...membership,
      userId: swap(membership.userId)
    })),
    messages: state.messages.map((message) => ({ ...message, authorId: swap(message.authorId) }))
  }
}

// Volta tudo ao estado de exemplo (usado ao sair da conta).
export function resetState(): ChatState {
  return createInitialState()
}
