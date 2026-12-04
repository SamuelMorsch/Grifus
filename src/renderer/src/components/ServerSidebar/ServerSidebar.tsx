import './ServerSidebar.css'
import { useCallback, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Plus } from 'lucide-react'
import { useChatStore } from '../../store/useChatStore'
import { useDismiss } from '../../hooks/useDismiss'
import type { ManagedItem, Server } from '../../types/chat'

interface ServerSidebarProps {
  onCreateServer: () => void
  onManage: (item: ManagedItem) => void
}

interface ContextMenuState {
  serverId: string
  x: number
  y: number
}

function ServerSidebar({ onCreateServer, onManage }: ServerSidebarProps) {
  const servers = useChatStore((state) => state.servers)
  const selectedServerId = useChatStore((state) => state.selectedServerId)
  const selectServer = useChatStore((state) => state.selectServer)

  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const closeMenu = useCallback(() => setContextMenu(null), [])

  useDismiss(contextMenu !== null, closeMenu, menuRef)

  function openContextMenu(event: MouseEvent<HTMLButtonElement>, server: Server) {
    event.preventDefault()

    setContextMenu({
      serverId: server.id,
      x: event.clientX,
      y: event.clientY
    })
  }

  function manage(action: ManagedItem['action'], server: Server) {
    onManage({ target: 'server', action, id: server.id, name: server.name })
    setContextMenu(null)
  }

  const menuServer = servers.find((server) => server.id === contextMenu?.serverId)

  return (
    <nav className="server-sidebar" aria-label="Servidores">
      <div className="server-logo" aria-hidden="true">
        Grifus
      </div>

      <div className="server-divider" aria-hidden="true" />

      {servers.map((server) => {
        const isSelected = selectedServerId === server.id

        return (
          <button
            key={server.id}
            className={isSelected ? 'server-button selected' : 'server-button'}
            onClick={() => {
              selectServer(server.id)
              setContextMenu(null)
            }}
            onContextMenu={(event) => openContextMenu(event, server)}
            title={server.name}
            aria-label={server.name}
            aria-current={isSelected ? 'true' : undefined}
          >
            <span className="server-indicator" aria-hidden="true" />

            {server.imageUrl ? (
              <img className="server-image" src={server.imageUrl} alt="" />
            ) : (
              <span className="server-initial">{server.name[0]}</span>
            )}
          </button>
        )
      })}

      <button
        className="server-button add-server-button"
        onClick={onCreateServer}
        title="Criar servidor"
        aria-label="Criar servidor"
      >
        <Plus size={22} aria-hidden="true" />
      </button>

      {contextMenu && menuServer && (
        <div
          ref={menuRef}
          className="menu server-menu"
          role="menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          <button
            className="menu-item"
            role="menuitem"
            onClick={() => manage('rename', menuServer)}
          >
            Renomear servidor
          </button>

          {servers.length > 1 && (
            <button
              className="menu-item menu-item-danger"
              role="menuitem"
              onClick={() => manage('delete', menuServer)}
            >
              Excluir servidor
            </button>
          )}
        </div>
      )}
    </nav>
  )
}

export default ServerSidebar
