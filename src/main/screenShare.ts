import { desktopCapturer, ipcMain, session } from 'electron'

// Deve espelhar a interface ScreenSourceInfo de src/renderer/src/env.d.ts
export interface ScreenSourceInfo {
  id: string
  name: string
  type: 'screen' | 'window'
  thumbnail: string
}

// Fonte escolhida pelo usuário. Vale para um único pedido de captura.
let selectedSourceId: string | null = null

export function registerScreenShare(): void {
  // A interface pede a lista de telas e janelas para montar o seletor.
  ipcMain.handle('screen-share:list-sources', async (): Promise<ScreenSourceInfo[]> => {
    const sources = await desktopCapturer.getSources({
      types: ['screen', 'window'],
      thumbnailSize: { width: 320, height: 180 }
    })

    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      type: source.id.startsWith('screen:') ? 'screen' : 'window',
      thumbnail: source.thumbnail.toDataURL()
    }))
  })

  // A interface informa qual fonte o usuário escolheu, antes de iniciar a captura.
  ipcMain.handle('screen-share:select-source', (_event, sourceId: unknown): void => {
    if (typeof sourceId !== 'string' || sourceId.length === 0) {
      throw new Error('Fonte de tela inválida')
    }

    selectedSourceId = sourceId
  })

  // Quando a interface chama getDisplayMedia(), o Electron pergunta aqui o que entregar.
  session.defaultSession.setDisplayMediaRequestHandler((_request, callback) => {
    const wantedId = selectedSourceId
    selectedSourceId = null

    if (!wantedId) {
      callback({})
      return
    }

    desktopCapturer.getSources({ types: ['screen', 'window'] }).then(
      (sources) => {
        const source = sources.find((item) => item.id === wantedId)

        // 'loopback' captura o áudio do sistema (só funciona no Windows).
        if (source) callback({ video: source, audio: 'loopback' })
        else callback({})
      },
      () => callback({})
    )
  })
}
