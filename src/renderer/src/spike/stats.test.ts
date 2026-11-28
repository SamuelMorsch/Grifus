import { describe, it, expect } from 'vitest'
import { bitrateMbps, encodeTimeMs, encoderKind, limitationLabel, parseSenderReport } from './stats'
import type { SenderSnapshot } from './stats'

function reportFrom(entries: Record<string, unknown>[]) {
  return {
    forEach: (callback: (value: Record<string, unknown>) => void) => entries.forEach(callback)
  }
}

function snapshot(
  timestamp: number,
  bytesSent: number,
  framesEncoded = 0,
  totalEncodeTimeSec = 0
): SenderSnapshot {
  return {
    timestamp,
    bytesSent,
    width: 1920,
    height: 1080,
    fps: 60,
    captureFps: 60,
    framesEncoded,
    totalEncodeTimeSec,
    targetBitrateMbps: 8,
    limitation: 'none',
    encoder: 'x',
    codec: 'video/H264',
    rttMs: null,
    packetsLost: null
  }
}

describe('parseSenderReport', () => {
  it('extrai os dados principais do envio de vídeo', () => {
    const result = parseSenderReport(
      reportFrom([
        { id: 'codec-1', type: 'codec', mimeType: 'video/H264' },
        { id: 'src-1', type: 'media-source', kind: 'video', framesPerSecond: 31 },
        {
          id: 'out-1',
          type: 'outbound-rtp',
          kind: 'video',
          timestamp: 5000,
          bytesSent: 1_000_000,
          frameWidth: 1920,
          frameHeight: 1080,
          framesPerSecond: 59,
          framesEncoded: 600,
          totalEncodeTime: 3,
          targetBitrate: 8_000_000,
          qualityLimitationReason: 'cpu',
          encoderImplementation: 'OpenH264',
          codecId: 'codec-1'
        },
        {
          id: 'remote-1',
          type: 'remote-inbound-rtp',
          kind: 'video',
          roundTripTime: 0.02,
          packetsLost: 3
        }
      ])
    )

    expect(result).toEqual({
      timestamp: 5000,
      bytesSent: 1_000_000,
      width: 1920,
      height: 1080,
      fps: 59,
      captureFps: 31,
      framesEncoded: 600,
      totalEncodeTimeSec: 3,
      targetBitrateMbps: 8,
      limitation: 'cpu',
      encoder: 'OpenH264',
      codec: 'video/H264',
      rttMs: 20,
      packetsLost: 3
    })
  })

  it('devolve null quando não há envio de vídeo', () => {
    expect(parseSenderReport(reportFrom([{ id: 'a', type: 'codec' }]))).toBeNull()
  })

  it('usa valores padrão quando faltam campos', () => {
    const result = parseSenderReport(
      reportFrom([{ id: 'out-1', type: 'outbound-rtp', kind: 'video' }])
    )

    expect(result?.limitation).toBe('none')
    expect(result?.encoder).toBe('desconhecido')
    expect(result?.codec).toBe('desconhecido')
    expect(result?.rttMs).toBeNull()
    expect(result?.captureFps).toBeNull()
  })

  it('escolhe a camada que mais enviou dados', () => {
    const result = parseSenderReport(
      reportFrom([
        { id: 'low', type: 'outbound-rtp', kind: 'video', bytesSent: 10, frameWidth: 640 },
        { id: 'high', type: 'outbound-rtp', kind: 'video', bytesSent: 999, frameWidth: 1920 }
      ])
    )

    expect(result?.width).toBe(1920)
  })
})

describe('bitrateMbps', () => {
  it('calcula o bitrate entre duas leituras', () => {
    // 1.000.000 bytes em 1 segundo = 8 Mbps
    expect(bitrateMbps(snapshot(1000, 0), snapshot(2000, 1_000_000))).toBe(8)
  })

  it('devolve null sem leitura anterior ou com tempo inválido', () => {
    expect(bitrateMbps(null, snapshot(2000, 1))).toBeNull()
    expect(bitrateMbps(snapshot(2000, 0), snapshot(2000, 1))).toBeNull()
  })
})

describe('encodeTimeMs', () => {
  it('calcula o tempo médio de codificação por quadro', () => {
    // 0,5 s gastos para codificar 60 quadros = cerca de 8,3 ms por quadro
    const result = encodeTimeMs(snapshot(1000, 0, 100, 1), snapshot(2000, 0, 160, 1.5))

    expect(Math.round((result ?? 0) * 10)).toBe(83)
  })

  it('devolve null sem leitura anterior ou sem quadros novos', () => {
    expect(encodeTimeMs(null, snapshot(2000, 0, 10, 1))).toBeNull()
    expect(encodeTimeMs(snapshot(1000, 0, 10, 1), snapshot(2000, 0, 10, 1))).toBeNull()
  })
})

describe('limitationLabel e encoderKind', () => {
  it('traduz o motivo da limitação', () => {
    expect(limitationLabel('none')).toBe('Nenhuma')
    expect(limitationLabel('cpu').startsWith('CPU')).toBe(true)
    expect(limitationLabel('bandwidth').startsWith('Banda')).toBe(true)
    expect(limitationLabel('other')).toBe('Outro motivo')
  })

  it('classifica o codificador pelo nome', () => {
    expect(encoderKind('MediaFoundationVideoEncodeAccelerator')).toBe('hardware')
    expect(encoderKind('OpenH264')).toBe('software')
    expect(encoderKind('libvpx')).toBe('software')
    expect(encoderKind('qualquer-coisa')).toBe('desconhecido')
  })
})
