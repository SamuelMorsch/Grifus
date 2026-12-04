export const AVATAR_COLOR_COUNT = 6

// Sempre devolve o mesmo número para o mesmo nome, entre 0 e count - 1.
export function avatarColorIndex(seed: string, count: number = AVATAR_COLOR_COUNT): number {
  let hash = 0

  for (const char of seed) {
    hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  }

  return hash % count
}

// Primeira letra do nome, em maiúscula, para usar no avatar.
export function initialOf(name: string): string {
  const first = Array.from(name.trim())[0]

  return first ? first.toUpperCase() : '?'
}
