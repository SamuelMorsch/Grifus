/// <reference types="vite/client" />

// Deve espelhar o que src/main/screenShare.ts devolve.
interface ScreenSourceInfo {
  id: string
  name: string
  type: 'screen' | 'window'
  thumbnail: string
}

// Deve espelhar o que o preload expõe em contextBridge.exposeInMainWorld('api', ...)
interface Window {
  api: {
    platform: string
    screenShare: {
      listSources: () => Promise<ScreenSourceInfo[]>
      selectSource: (sourceId: string) => Promise<void>
    }
    session: {
      load: () => Promise<string | null>
      save: (token: string) => Promise<void>
      clear: () => Promise<void>
    }
  }
}
