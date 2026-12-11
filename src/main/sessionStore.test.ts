import { mkdtemp, readFile, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, it, expect } from 'vitest'
import { createSessionStore } from './sessionStore'
import type { TokenCipher } from './sessionStore'

// Criptografia de mentirinha, só para os testes: marca o texto com um prefixo.
const fakeCipher: TokenCipher = {
  isAvailable: () => true,
  encrypt: (text) => Buffer.from(`cifrado:${text}`),
  decrypt: (data) => {
    const text = data.toString()

    if (!text.startsWith('cifrado:')) throw new Error('dados inválidos')

    return text.slice('cifrado:'.length)
  }
}

let directory = ''
let filePath = ''

beforeEach(async () => {
  directory = await mkdtemp(path.join(os.tmpdir(), 'grifus-session-'))
  filePath = path.join(directory, 'dados', 'session.bin')
})

afterEach(async () => {
  await rm(directory, { recursive: true, force: true })
})

describe('createSessionStore', () => {
  it('guarda e recupera o token', async () => {
    const store = createSessionStore(filePath, fakeCipher)

    await store.save('meu-token')

    expect(await store.load()).toBe('meu-token')
  })

  it('não grava o token em texto no arquivo', async () => {
    await createSessionStore(filePath, fakeCipher).save('meu-token')

    const content = (await readFile(filePath)).toString()

    expect(content === 'meu-token').toBe(false)
    expect(content.startsWith('cifrado:')).toBe(true)
  })

  it('devolve null quando não há nada guardado', async () => {
    expect(await createSessionStore(filePath, fakeCipher).load()).toBeNull()
  })

  it('devolve null quando o arquivo está corrompido', async () => {
    const store = createSessionStore(filePath, fakeCipher)

    await store.save('meu-token')
    await createSessionStore(filePath, { ...fakeCipher, encrypt: () => Buffer.from('lixo') }).save(
      'x'
    )

    expect(await store.load()).toBeNull()
  })

  it('clear apaga o token e pode ser chamado sem nada guardado', async () => {
    const store = createSessionStore(filePath, fakeCipher)

    await store.clear()
    await store.save('meu-token')
    await store.clear()

    expect(await store.load()).toBeNull()
  })

  it('sem criptografia disponível, não guarda nem lê nada', async () => {
    const unavailable: TokenCipher = { ...fakeCipher, isAvailable: () => false }
    const store = createSessionStore(filePath, unavailable)

    await store.save('meu-token')

    expect(await store.load()).toBeNull()
    expect(await createSessionStore(filePath, fakeCipher).load()).toBeNull()
  })
})
