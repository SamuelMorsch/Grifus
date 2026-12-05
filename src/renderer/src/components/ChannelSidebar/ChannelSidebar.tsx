import './ChannelSidebar.css'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Ellipsis, Hash, Plus, Volume2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useChatStore } from '../../store/useChatStore'
import { useDismiss } from '../../hooks/useDismiss'
import UserPanel from '../UserPanel/UserPanel'
import type { Channel, ChannelType, ManagedItem } from '../../types/chat'

interface ChannelRowProps {
  channel: Channel
  icon: LucideIcon
  isVoice?: boolean
  isSelected: boolean
  isMenuOpen: boolean
  canDelete: boolean
  onSelect: () => void
  onToggleMenu: () => void
  onCloseMenu: () => void
  onManage: (action: ManagedItem['action']) => void
}

function ChannelRow({
  channel,
  icon: Icon,
  isVoice = false,
  isSelected,
  isMenuOpen,
  canDelete,
  onSelect,
  onToggleMenu,
  onCloseMenu,
  onManage
}: ChannelRowProps) {
  const rowRef = useRef<HTMLDivElement>(null)

  useDismiss(isMenuOpen, onCloseMenu, rowRef)

  const rowClasses = ['channel-row']

  if (isSelected) rowClasses.push('selected')
  if (isVoice) rowClasses.push('voice')
  if (isMenuOpen) rowClasses.push('menu-open')

  return (
    <div className={rowClasses.join(' ')} ref={rowRef}>
      <button
        className="channel-item"
        onClick={onSelect}
        aria-current={isSelected ? 'true' : undefined}
      >
        <Icon size={18} aria-hidden="true" />
        <span className="channel-name">{channel.name}</span>
      </button>

      <button
        className="channel-options-button"
        onClick={onToggleMenu}
        title="Opções do canal"
        aria-label={`Opções do canal ${channel.name}`}
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
      >
        <Ellipsis size={16} aria-hidden="true" />
      </button>

      {isMenuOpen && (
        <div className="menu channel-menu" role="menu">
          <button className="menu-item" role="menuitem" onClick={() => onManage('rename')}>
            Renomear canal
          </button>

          {canDelete && (
            <button
              className="menu-item menu-item-danger"
              role="menuitem"
              onClick={() => onManage('delete')}
            >
              Excluir canal
            </button>
          )}
        </div>
      )}
    </div>
  )
}

interface ChannelSidebarProps {
  onCreateChannel: (type: ChannelType) => void
  onManage: (item: ManagedItem) => void
}

function ChannelSidebar({ onCreateChannel, onManage }: ChannelSidebarProps) {
  const servers = useChatStore((state) => state.servers)
  const channels = useChatStore((state) => state.channels)
  const selectedServerId = useChatStore((state) => state.selectedServerId)
  const selectedTextChannelId = useChatStore((state) => state.selectedTextChannelId)
  const selectedVoiceChannelId = useChatStore((state) => state.selectedVoiceChannelId)
  const selectTextChannel = useChatStore((state) => state.selectTextChannel)
  const selectVoiceChannel = useChatStore((state) => state.selectVoiceChannel)

  const [openMenuId, setOpenMenuId] = useState<string | null>(null)

  const closeMenu = useCallback(() => setOpenMenuId(null), [])

  const server = servers.find((item) => item.id === selectedServerId)

  const textChannels = useMemo(
    () =>
      channels.filter(
        (channel) => channel.serverId === selectedServerId && channel.type === 'text'
      ),
    [channels, selectedServerId]
  )

  const voiceChannels = useMemo(
    () =>
      channels.filter(
        (channel) => channel.serverId === selectedServerId && channel.type === 'voice'
      ),
    [channels, selectedServerId]
  )

  function toggleMenu(channelId: string) {
    setOpenMenuId((current) => (current === channelId ? null : channelId))
  }

  function manage(channel: Channel, action: ManagedItem['action']) {
    onManage({ target: 'channel', action, id: channel.id, name: channel.name })
    setOpenMenuId(null)
  }

  if (!server) return null

  return (
    <aside className="channel-sidebar" aria-label="Canais">
      <header className="channel-sidebar-header">
        <h2 className="server-name">{server.name}</h2>
      </header>

      <div className="channel-sidebar-body">
        <section>
          <div className="channel-category-header">
            <h3 className="channel-category">Canais de texto</h3>

            <button
              className="add-channel-button"
              onClick={() => onCreateChannel('text')}
              title="Criar canal de texto"
              aria-label="Criar canal de texto"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>

          {textChannels.map((channel) => (
            <ChannelRow
              key={channel.id}
              channel={channel}
              icon={Hash}
              isSelected={selectedTextChannelId === channel.id}
              isMenuOpen={openMenuId === channel.id}
              canDelete={textChannels.length > 1}
              onSelect={() => {
                selectTextChannel(channel.id)
                setOpenMenuId(null)
              }}
              onToggleMenu={() => toggleMenu(channel.id)}
              onCloseMenu={closeMenu}
              onManage={(action) => manage(channel, action)}
            />
          ))}
        </section>

        <section>
          <div className="channel-category-header">
            <h3 className="channel-category">Canais de voz</h3>

            <button
              className="add-channel-button"
              onClick={() => onCreateChannel('voice')}
              title="Criar canal de voz"
              aria-label="Criar canal de voz"
            >
              <Plus size={16} aria-hidden="true" />
            </button>
          </div>

          {voiceChannels.map((channel) => (
            <ChannelRow
              key={channel.id}
              channel={channel}
              icon={Volume2}
              isVoice
              isSelected={selectedVoiceChannelId === channel.id}
              isMenuOpen={openMenuId === channel.id}
              canDelete={true}
              onSelect={() => {
                selectVoiceChannel(channel.id)
                setOpenMenuId(null)
              }}
              onToggleMenu={() => toggleMenu(channel.id)}
              onCloseMenu={closeMenu}
              onManage={(action) => manage(channel, action)}
            />
          ))}
        </section>
      </div>
      <UserPanel />
    </aside>
  )
}

export default ChannelSidebar
