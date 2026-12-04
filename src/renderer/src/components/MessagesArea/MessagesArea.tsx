import './MessagesArea.css'
import { useEffect, useMemo, useRef } from 'react'
import { Hash } from 'lucide-react'
import Avatar from '../Avatar/Avatar'
import { useChatStore } from '../../store/useChatStore'

function formatTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

function MessagesArea() {
  const allMessages = useChatStore((state) => state.messages)
  const users = useChatStore((state) => state.users)
  const channelId = useChatStore((state) => state.selectedTextChannelId)
  const channelName = useChatStore(
    (state) =>
      state.channels.find((channel) => channel.id === state.selectedTextChannelId)?.name ?? ''
  )

  const endRef = useRef<HTMLDivElement>(null)

  const messages = useMemo(
    () => allMessages.filter((message) => message.channelId === channelId),
    [allMessages, channelId]
  )

  const authorNames = useMemo(
    () => new Map(users.map((user): [string, string] => [user.id, user.name])),
    [users]
  )

  // Sempre rola até a última mensagem ao trocar de canal ou receber uma nova.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [messages])

  return (
    <section className="messages-area" role="log" aria-label="Mensagens" aria-live="polite">
      {messages.length === 0 && (
        <div className="messages-empty">
          <div className="messages-empty-icon">
            <Hash size={32} aria-hidden="true" />
          </div>
          <h3>Bem-vindo ao #{channelName}</h3>
          <p>Este é o começo do canal. Envie a primeira mensagem!</p>
        </div>
      )}

      {messages.map((message) => {
        const authorName = authorNames.get(message.authorId) ?? 'Usuário desconhecido'

        return (
          <article className="message" key={message.id}>
            <Avatar name={authorName} />

            <div className="message-body">
              <div className="message-header">
                <strong>{authorName}</strong>
                <time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time>
              </div>

              <p className="message-text">{message.content}</p>
            </div>
          </article>
        )
      })}

      <div ref={endRef} />
    </section>
  )
}

export default MessagesArea
