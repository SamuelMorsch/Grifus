// Funções puras para interpretar as estatísticas de envio do WebRTC.
// Ficam separadas da interface para poderem ser testadas.

type StatEntry = Record<string, unknown>

interface StatsSource {
  forEach(callback: (value: StatEntry) => void): void
}

export interface SenderSnapshot {
  timestamp: number
  bytesSent: number
  width: number
  height: number
  fps: number
  captureFps: number | null
  framesEncoded: number
  totalEncodeTimeSec: number
  targetBitrateMbps: number | null
  limitation: string
  encoder: string
  codec: string
  rttMs: number | null
  packetsLost: number | null
}

const asNumber = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null

const asString = (value: unknown): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null

export function parseSenderReport(report: StatsSource): SenderSnapshot | null {
  const outbounds: StatEntry[] = []
  const remotes: StatEntry[] = []
  const sources: StatEntry[] = []
  const codecs = new Map<string, string>()

  report.forEach((entry) => {
    if (entry.type === 'outbound-rtp' && entry.kind === 'video') outbounds.push(entry)
    if (entry.type === 'remote-inbound-rtp' && entry.kind === 'video') remotes.push(entry)
    if (entry.type === 'media-source' && entry.kind === 'video') sources.push(entry)

    const id = asString(entry.id)
    const mimeType = asString(entry.mimeType)

    if (entry.type === 'codec' && id && mimeType) codecs.set(id, mimeType)
  })

  if (outbounds.length === 0) return null

  // Se houver mais de uma camada, usa a que mais enviou dados.
  const outbound = outbounds.reduce((best, current) =>
    (asNumber(current.bytesSent) ?? 0) > (asNumber(best.bytesSent) ?? 0) ? current : best
  )

  const remote = remotes[0] ?? null
  const source = sources[0] ?? null
  const codecId = asString(outbound.codecId)
  const targetBitrate = asNumber(outbound.targetBitrate)
  const roundTripTime = remote ? asNumber(remote.roundTripTime) : null

  return {
    timestamp: asNumber(outbound.timestamp) ?? 0,
    bytesSent: asNumber(outbound.bytesSent) ?? 0,
    width: asNumber(outbound.frameWidth) ?? 0,
    height: asNumber(outbound.frameHeight) ?? 0,
    fps: asNumber(outbound.framesPerSecond) ?? 0,
    // Quadros que a captura entrega ao codificador, antes de codificar.
    captureFps: source ? asNumber(source.framesPerSecond) : null,
    framesEncoded: asNumber(outbound.framesEncoded) ?? 0,
    totalEncodeTimeSec: asNumber(outbound.totalEncodeTime) ?? 0,
    targetBitrateMbps: targetBitrate !== null ? targetBitrate / 1_000_000 : null,
    limitation: asString(outbound.qualityLimitationReason) ?? 'none',
    encoder: asString(outbound.encoderImplementation) ?? 'desconhecido',
    codec: codecId ? (codecs.get(codecId) ?? 'desconhecido') : 'desconhecido',
    rttMs: roundTripTime !== null ? roundTripTime * 1000 : null,
    packetsLost: remote ? asNumber(remote.packetsLost) : null
  }
}

// Bitrate real (em Mbps) entre duas leituras consecutivas.
export function bitrateMbps(
  previous: SenderSnapshot | null,
  current: SenderSnapshot
): number | null {
  if (!previous) return null

  const seconds = (current.timestamp - previous.timestamp) / 1000

  if (seconds <= 0) return null

  return ((current.bytesSent - previous.bytesSent) * 8) / seconds / 1_000_000
}

// Tempo médio (em ms) que o codificador gastou por quadro entre duas leituras.
// Para 60 fps, o limite é cerca de 16,7 ms por quadro.
export function encodeTimeMs(
  previous: SenderSnapshot | null,
  current: SenderSnapshot
): number | null {
  if (!previous) return null

  const frames = current.framesEncoded - previous.framesEncoded

  if (frames <= 0) return null

  return ((current.totalEncodeTimeSec - previous.totalEncodeTimeSec) / frames) * 1000
}

export function limitationLabel(reason: string): string {
  switch (reason) {
    case 'none':
      return 'Nenhuma'
    case 'cpu':
      return 'CPU (o computador não consegue codificar mais rápido)'
    case 'bandwidth':
      return 'Banda (a rede não comporta o bitrate)'
    default:
      return 'Outro motivo'
  }
}

// Heurística pelo nome que o Chromium informa: serve para ter uma ideia, não é garantia.
export function encoderKind(encoder: string): 'hardware' | 'software' | 'desconhecido' {
  const name = encoder.toLowerCase()

  if (/mediafoundation|d3d|nvenc|amf|quicksync|qsv|external|hardware/.test(name)) return 'hardware'
  if (/libvpx|openh264|libaom|dav1d|svt|software|simulcast/.test(name)) return 'software'

  return 'desconhecido'
}
