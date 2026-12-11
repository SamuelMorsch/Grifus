import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Quem sabe criptografar e descriptografar texto. No app, é o Windows (via Electron safeStorage).
export interface TokenCipher {
  isAvailable(): boolean
  encrypt(text: string): Buffer
  decrypt(data: Buffer): string
}

// Guarda o token de login num arquivo, sempre criptografado. Sem criptografia disponível,
// não guarda nada (a pessoa só precisa entrar de novo na próxima vez).
export function createSessionStore(filePath: string, cipher: TokenCipher) {
  return {
    async load(): Promise<string | null> {
      if (!cipher.isAvailable()) return null

      try {
        return cipher.decrypt(await readFile(filePath))
      } catch {
        // Arquivo inexistente ou ilegível: trata como "sem login guardado".
        return null
      }
    },

    async save(token: string): Promise<void> {
      if (!cipher.isAvailable()) return

      await mkdir(path.dirname(filePath), { recursive: true })
      await writeFile(filePath, cipher.encrypt(token))
    },

    async clear(): Promise<void> {
      await rm(filePath, { force: true })
    }
  }
}
