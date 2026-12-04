import './MessageInput.css'
import { useState } from 'react'
import type { ChangeEvent, FormEvent, KeyboardEvent } from 'react'
import { useChatStore } from '../../store/useChatStore'

function MessageInput() {
  const sendMessage = useChatStore((state) => state.sendMessage)
  const channelName = useChatStore(
    (state) =>
      state.channels.find((channel) => channel.id === state.selectedTextChannelId)?.name ?? ''
  )
  const [content, setContent] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!content.trim()) return

    sendMessage(content)
    setContent('')
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setContent(event.target.value)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  return (
    <form className="message-form" onSubmit={handleSubmit}>
      <textarea
        className="message-textarea"
        value={content}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={`Conversar em #${channelName}`}
        aria-label={`Mensagem para #${channelName}`}
        rows={1}
      />
    </form>
  )
}

export default MessageInput
