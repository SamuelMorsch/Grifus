import type { Message } from '../types/chat'

// Mensagens do mesmo autor com menos de 5 minutos entre si ficam agrupadas.
export const GROUP_WINDOW_MS = 5 * 60 * 1000

export interface MessageItem {
  message: Message
  // Só a primeira mensagem do grupo mostra avatar, nome e horário.
  showHeader: boolean
}

export function groupMessages(
  messages: Message[],
  windowMs: number = GROUP_WINDOW_MS
): MessageItem[] {
  return messages.map((message, index) => {
    const previous = index > 0 ? messages[index - 1] : null

    const isContinuation =
      previous !== null &&
      previous.authorId === message.authorId &&
      Date.parse(message.createdAt) - Date.parse(previous.createdAt) <= windowMs

    return { message, showHeader: !isContinuation }
  })
}
