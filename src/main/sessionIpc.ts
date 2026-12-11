import { app, ipcMain, safeStorage } from 'electron'
import path from 'node:path'
import { createSessionStore } from './sessionStore'

// Liga o armazenamento do token de login à interface, usando a criptografia do Windows.
export function registerSessionHandlers(): void {
  const store = createSessionStore(path.join(app.getPath('userData'), 'session.bin'), {
    isAvailable: () => safeStorage.isEncryptionAvailable(),
    encrypt: (text) => safeStorage.encryptString(text),
    decrypt: (data) => safeStorage.decryptString(data)
  })

  ipcMain.handle('session:load', () => store.load())

  ipcMain.handle('session:save', (_event, token: unknown) => {
    if (typeof token !== 'string' || token.length === 0 || token.length > 512) {
      throw new Error('Token inválido')
    }

    return store.save(token)
  })

  ipcMain.handle('session:clear', () => store.clear())
}
