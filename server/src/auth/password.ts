import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import type { ScryptOptions } from 'node:crypto'

// Senhas são guardadas com scrypt (recomendado pela OWASP), com um sal diferente por usuário.
// Formato guardado: scrypt$custo$bloco$paralelismo$sal$hash
const KEY_LENGTH = 64
const COST = 2 ** 15
const BLOCK_SIZE = 8
const PARALLELIZATION = 1

function memoryLimit(cost: number, blockSize: number): number {
  // O scrypt usa cerca de 128 * custo * bloco bytes; deixamos uma folga de 2x.
  return 128 * cost * blockSize * 2
}

function deriveKey(
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptOptions
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error)
      else resolve(derivedKey)
    })
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)

  const key = await deriveKey(password, salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELIZATION,
    maxmem: memoryLimit(COST, BLOCK_SIZE)
  })

  return [
    'scrypt',
    COST,
    BLOCK_SIZE,
    PARALLELIZATION,
    salt.toString('base64'),
    key.toString('base64')
  ].join('$')
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$')

  if (parts.length !== 6 || parts[0] !== 'scrypt') return false

  const cost = Number(parts[1])
  const blockSize = Number(parts[2])
  const parallelization = Number(parts[3])
  const salt = Buffer.from(parts[4], 'base64')
  const expected = Buffer.from(parts[5], 'base64')

  const isValidNumber = (value: number) => Number.isInteger(value) && value > 0

  if (![cost, blockSize, parallelization].every(isValidNumber) || expected.length === 0) {
    return false
  }

  try {
    const actual = await deriveKey(password, salt, expected.length, {
      N: cost,
      r: blockSize,
      p: parallelization,
      maxmem: memoryLimit(cost, blockSize)
    })

    return actual.length === expected.length && timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}
