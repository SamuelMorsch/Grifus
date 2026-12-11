import './App.css'
import { Suspense, lazy, useEffect, useState } from 'react'
import ServerSidebar from './components/ServerSidebar/ServerSidebar'
import ChannelSidebar from './components/ChannelSidebar/ChannelSidebar'
import ChatArea from './components/ChatArea/ChatArea'
import MemberList from './components/MemberList/MemberList'
import TitleBar from './components/TitleBar/TitleBar'
import AuthScreen from './components/AuthScreen/AuthScreen'
import CreateServerModal from './components/CreateServerModal/CreateServerModal'
import CreateChannelModal from './components/CreateChannelModal/CreateChannelModal'
import ManageItemModal from './components/ManageItemModal/ManageItemModal'
import { useAuthStore } from './store/useAuthStore'
import { useChatStore } from './store/useChatStore'
import type { ChannelType, ManagedItem } from './types/chat'

// Protótipo de compartilhamento de tela: existe só em desenvolvimento.
const SpikeLauncher = import.meta.env.DEV ? lazy(() => import('./spike/SpikeLauncher')) : null

function App() {
  const authStatus = useAuthStore((state) => state.status)
  const authUser = useAuthStore((state) => state.user)
  const restoreSession = useAuthStore((state) => state.restoreSession)
  const identifyCurrentUser = useChatStore((state) => state.identifyCurrentUser)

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

  // Ao abrir o app, tenta entrar com o login que ficou guardado.
  useEffect(() => {
    void restoreSession()
  }, [restoreSession])

  // Enquanto os dados do chat ainda são de exemplo, eles passam a ser da pessoa que fez login.
  useEffect(() => {
    if (authUser) identifyCurrentUser(authUser)
  }, [authUser, identifyCurrentUser])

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

  if (authStatus !== 'signed-in') {
    return (
      <div className="app">
        <TitleBar />

        {authStatus === 'loading' ? (
          <div className="auth-loading">Carregando...</div>
        ) : (
          <AuthScreen />
        )}
      </div>
    )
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
