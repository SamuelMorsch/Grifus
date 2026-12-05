import './App.css'
import { Suspense, lazy, useState } from 'react'
import ServerSidebar from './components/ServerSidebar/ServerSidebar'
import ChannelSidebar from './components/ChannelSidebar/ChannelSidebar'
import ChatArea from './components/ChatArea/ChatArea'
import MemberList from './components/MemberList/MemberList'
import TitleBar from './components/TitleBar/TitleBar'
import CreateServerModal from './components/CreateServerModal/CreateServerModal'
import CreateChannelModal from './components/CreateChannelModal/CreateChannelModal'
import ManageItemModal from './components/ManageItemModal/ManageItemModal'
import { useChatStore } from './store/useChatStore'
import type { ChannelType, ManagedItem } from './types/chat'

// Protótipo de compartilhamento de tela: existe só em desenvolvimento.
const SpikeLauncher = import.meta.env.DEV ? lazy(() => import('./spike/SpikeLauncher')) : null

function App() {
  const createServer = useChatStore((state) => state.createServer)
  const renameServer = useChatStore((state) => state.renameServer)
  const deleteServer = useChatStore((state) => state.deleteServer)
  const createChannel = useChatStore((state) => state.createChannel)
  const renameChannel = useChatStore((state) => state.renameChannel)
  const deleteChannel = useChatStore((state) => state.deleteChannel)

  // Estado só da interface: modais abertos e visibilidade da lista de membros.
  const [isCreateServerOpen, setIsCreateServerOpen] = useState(false)
  const [createChannelType, setCreateChannelType] = useState<ChannelType | null>(null)
  const [managedItem, setManagedItem] = useState<ManagedItem | null>(null)
  const [isMembersOpen, setIsMembersOpen] = useState(true)

  function handleCreateServer(name: string) {
    createServer(name)
    setIsCreateServerOpen(false)
  }

  function handleCreateChannel(name: string, type: ChannelType) {
    createChannel(name, type)
    setCreateChannelType(null)
  }

  function handleConfirmManage(newName: string | null) {
    if (!managedItem) return

    const { target, action, id } = managedItem

    if (action === 'rename' && newName !== null) {
      if (target === 'server') renameServer(id, newName)
      else renameChannel(id, newName)
    }

    if (action === 'delete') {
      if (target === 'server') deleteServer(id)
      else deleteChannel(id)
    }

    setManagedItem(null)
  }

  return (
    <div className="app">
      <TitleBar />

      <div className="app-body">
        <ServerSidebar
          onCreateServer={() => setIsCreateServerOpen(true)}
          onManage={setManagedItem}
        />

        <ChannelSidebar onCreateChannel={setCreateChannelType} onManage={setManagedItem} />

        <ChatArea
          isMembersOpen={isMembersOpen}
          onToggleMembers={() => setIsMembersOpen((open) => !open)}
        />

        {isMembersOpen && <MemberList />}
      </div>

      {isCreateServerOpen && (
        <CreateServerModal
          onClose={() => setIsCreateServerOpen(false)}
          onCreate={handleCreateServer}
        />
      )}

      {createChannelType && (
        <CreateChannelModal
          type={createChannelType}
          onClose={() => setCreateChannelType(null)}
          onCreate={handleCreateChannel}
        />
      )}

      {managedItem && (
        <ManageItemModal
          item={managedItem}
          onClose={() => setManagedItem(null)}
          onConfirm={handleConfirmManage}
        />
      )}

      {SpikeLauncher && (
        <Suspense fallback={null}>
          <SpikeLauncher />
        </Suspense>
      )}
    </div>
  )
}

export default App
