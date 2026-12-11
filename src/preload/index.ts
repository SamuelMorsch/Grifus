import { contextBridge, ipcRenderer } from 'electron'
import type { ScreenSourceInfo } from '../main/screenShare'

// Tudo que a interface pode pedir ao sistema entra aqui, de forma explícita.
// Se mudar algo aqui, atualize também o tipo em src/renderer/src/env.d.ts.
contextBridge.exposeInMainWorld('api', {
  platform: process.platform,
  screenShare: {
    listSources: (): Promise<ScreenSourceInfo[]> => ipcRenderer.invoke('screen-share:list-sources'),
    selectSource: (sourceId: string): Promise<void> =>
      ipcRenderer.invoke('screen-share:select-source', sourceId)
  },
  session: {
    load: (): Promise<string | null> => ipcRenderer.invoke('session:load'),
    save: (token: string): Promise<void> => ipcRenderer.invoke('session:save', token),
    clear: (): Promise<void> => ipcRenderer.invoke('session:clear')
  }
})
