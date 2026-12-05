import { describe, it, expect } from 'vitest'
import { groupMessages } from './messageGroups'
import type { Message } from '../types/chat'

function message(id: string, authorId: string, minute: number): Message {
  return {
    id,
    channelId: 'c1',
    authorId,
    content: id,
    createdAt: new Date(Date.UTC(2026, 10, 12, 12, minute)).toISOString()
  }
}

function headers(messages: Message[]): string {
  return groupMessages(messages)
    .map((item) => (item.showHeader ? 'H' : '-'))
    .join('')
}

describe('groupMessages', () => {
  it('mostra o cabeçalho na primeira mensagem', () => {
    expect(headers([message('1', 'a', 0)])).toBe('H')
  })

  it('agrupa mensagens seguidas do mesmo autor', () => {
    expect(headers([message('1', 'a', 0), message('2', 'a', 1), message('3', 'a', 2)])).toBe('H--')
  })

  it('separa quando o autor muda', () => {
    expect(headers([message('1', 'a', 0), message('2', 'b', 1), message('3', 'a', 2)])).toBe('HHH')
  })

  it('separa quando passam mais de 5 minutos', () => {
    expect(headers([message('1', 'a', 0), message('2', 'a', 5), message('3', 'a', 11)])).toBe('H-H')
  })

  it('devolve lista vazia sem mensagens', () => {
    expect(groupMessages([]).length).toBe(0)
  })

  it('mostra o cabeçalho quando a data é inválida', () => {
    const broken: Message = { ...message('2', 'a', 1), createdAt: 'data-invalida' }

    expect(headers([message('1', 'a', 0), broken])).toBe('HH')
  })
})
