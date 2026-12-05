import './ChatArea.css'
import { Hash, Users } from 'lucide-react'
import MessagesArea from '../MessagesArea/MessagesArea'
import MessageInput from '../MessageInput/MessageInput'
import { useChatStore } from '../../store/useChatStore'

interface ChatAreaProps {
  isMembersOpen: boolean
  onToggleMembers: () => void
}

function ChatArea({ isMembersOpen, onToggleMembers }: ChatAreaProps) {
  const channelName = useChatStore(
    (state) =>
      state.channels.find((channel) => channel.id === state.selectedTextChannelId)?.name ?? ''
  )

  const membersLabel = isMembersOpen ? 'Ocultar lista de membros' : 'Mostrar lista de membros'

  return (
    <main className="chat-area">
      <header className="chat-header">
        <Hash size={20} aria-hidden="true" />
        <h2>{channelName}</h2>

        <button
          className="icon-button chat-header-button"
          onClick={onToggleMembers}
          title={membersLabel}
          aria-label={membersLabel}
          aria-pressed={isMembersOpen}
        >
          <Users size={20} aria-hidden="true" />
        </button>
      </header>

      <MessagesArea />

      <MessageInput />
    </main>
  )
}

export default ChatArea
