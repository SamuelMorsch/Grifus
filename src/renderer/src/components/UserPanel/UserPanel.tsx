import './UserPanel.css'
import { useCallback, useRef, useState } from 'react'
import { Headphones, HeadphoneOff, LogOut, Mic, MicOff, Settings } from 'lucide-react'
import Avatar from '../Avatar/Avatar'
import { STATUS_LABELS, STATUS_ORDER } from '../../lib/members'
import { useDismiss } from '../../hooks/useDismiss'
import { useAuthStore } from '../../store/useAuthStore'
import { useChatStore } from '../../store/useChatStore'

function UserPanel() {
  const currentUserId = useChatStore((state) => state.currentUserId)
  const users = useChatStore((state) => state.users)
  const isMicMuted = useChatStore((state) => state.isMicMuted)
  const isDeafened = useChatStore((state) => state.isDeafened)
  const setUserStatus = useChatStore((state) => state.setUserStatus)
  const toggleMic = useChatStore((state) => state.toggleMic)
  const toggleDeafen = useChatStore((state) => state.toggleDeafen)
  const resetChat = useChatStore((state) => state.resetState)
  const logout = useAuthStore((state) => state.logout)

  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  const closeMenu = useCallback(() => setIsStatusMenuOpen(false), [])

  useDismiss(isStatusMenuOpen, closeMenu, panelRef)

  const user = users.find((item) => item.id === currentUserId)

  if (!user) return null

  // Com o áudio desativado, o microfone também fica sem funcionar.
  const isMicOff = isMicMuted || isDeafened

  const micLabel = isMicOff ? 'Ativar microfone' : 'Silenciar microfone'
  const deafenLabel = isDeafened ? 'Reativar áudio' : 'Desativar áudio'

  function handleLogout() {
    resetChat()
    void logout()
  }

  return (
    <div className="user-panel" ref={panelRef}>
      <button
        className="user-panel-profile"
        onClick={() => setIsStatusMenuOpen((open) => !open)}
        aria-haspopup="menu"
        aria-expanded={isStatusMenuOpen}
        title="Alterar status"
      >
        <Avatar name={user.name} size={36} status={user.status} />

        <span className="user-panel-text">
          <span className="user-panel-name">{user.name}</span>
          <span className="user-panel-status">{STATUS_LABELS[user.status]}</span>
        </span>
      </button>

      <div className="user-panel-actions">
        <button
          className={isMicOff ? 'icon-button active' : 'icon-button'}
          onClick={toggleMic}
          title={micLabel}
          aria-label={micLabel}
          aria-pressed={isMicOff}
        >
          {isMicOff ? (
            <MicOff size={18} aria-hidden="true" />
          ) : (
            <Mic size={18} aria-hidden="true" />
          )}
        </button>

        <button
          className={isDeafened ? 'icon-button active' : 'icon-button'}
          onClick={toggleDeafen}
          title={deafenLabel}
          aria-label={deafenLabel}
          aria-pressed={isDeafened}
        >
          {isDeafened ? (
            <HeadphoneOff size={18} aria-hidden="true" />
          ) : (
            <Headphones size={18} aria-hidden="true" />
          )}
        </button>

        <button
          className="icon-button"
          disabled
          title="Configurações (em breve)"
          aria-label="Configurações (em breve)"
        >
          <Settings size={18} aria-hidden="true" />
        </button>

        <button className="icon-button" onClick={handleLogout} title="Sair" aria-label="Sair">
          <LogOut size={18} aria-hidden="true" />
        </button>
      </div>

      {isStatusMenuOpen && (
        <div className="menu user-status-menu" role="menu">
          {STATUS_ORDER.map((status) => (
            <button
              key={status}
              className="menu-item"
              role="menuitemradio"
              aria-checked={user.status === status}
              onClick={() => {
                setUserStatus(user.id, status)
                setIsStatusMenuOpen(false)
              }}
            >
              <span className="status-swatch" data-status={status} aria-hidden="true" />
              {STATUS_LABELS[status]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default UserPanel
