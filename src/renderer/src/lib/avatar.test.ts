import { describe, it, expect } from 'vitest'
import { AVATAR_COLOR_COUNT, avatarColorIndex, initialOf } from './avatar'

describe('avatarColorIndex', () => {
  it('devolve sempre o mesmo índice para o mesmo nome', () => {
    expect(avatarColorIndex('Samuel')).toBe(avatarColorIndex('Samuel'))
  })

  it('devolve um índice dentro do intervalo', () => {
    for (const name of ['Samuel', 'João', 'Maria', '', 'a', '😀 teste']) {
      const index = avatarColorIndex(name)

      expect(index >= 0 && index < AVATAR_COLOR_COUNT).toBe(true)
    }
  })

  it('respeita a quantidade de cores informada', () => {
    expect(avatarColorIndex('Samuel', 1)).toBe(0)
  })

  it('usa mais de uma cor para nomes diferentes', () => {
    const names = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Eva', 'Fábio', 'Gabi', 'Hugo']
    const indexes = new Set(names.map((name) => avatarColorIndex(name)))

    expect(indexes.size > 1).toBe(true)
  })
})

describe('initialOf', () => {
  it('devolve a primeira letra em maiúscula', () => {
    expect(initialOf('samuel')).toBe('S')
    expect(initialOf('  joão')).toBe('J')
  })

  it('devolve ? para nome vazio', () => {
    expect(initialOf('')).toBe('?')
    expect(initialOf('   ')).toBe('?')
  })

  it('funciona com emoji', () => {
    expect(initialOf('😀 festa')).toBe('😀')
  })
})
