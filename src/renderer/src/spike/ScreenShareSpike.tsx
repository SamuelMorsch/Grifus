import { useEffect, useRef, useState } from 'react'
import { Room, RoomEvent, Track } from 'livekit-client'
import type {
  LocalTrackPublication,
  RemoteParticipant,
  RemoteTrack,
  RemoteTrackPublication,
  ScreenShareCaptureOptions,
  TrackPublishOptions,
  VideoCodec
} from 'livekit-client'
import SourcePicker from './SourcePicker'
import { AudioTile, VideoTile } from './RemoteMedia'
import { bitrateMbps, encodeTimeMs, encoderKind, limitationLabel, parseSenderReport } from './stats'
import type { SenderSnapshot } from './stats'

type QualityKey = '720p30' | '1080p30' | '1080p60' | '1440p60'
type ShareMode = 'motion' | 'detail'
type ConnectionStatus = 'idle' | 'connecting' | 'connected' | 'error'

interface QualityPreset {
  label: string
  width: number
  height: number
  frameRate: number
  bitrateMbps: number
}

const QUALITY_PRESETS: Record<QualityKey, QualityPreset> = {
  '720p30': { label: '720p · 30 fps', width: 1280, height: 720, frameRate: 30, bitrateMbps: 3 },
  '1080p30': { label: '1080p · 30 fps', width: 1920, height: 1080, frameRate: 30, bitrateMbps: 5 },
  '1080p60': { label: '1080p · 60 fps', width: 1920, height: 1080, frameRate: 60, bitrateMbps: 8 },
  '1440p60': { label: '1440p · 60 fps', width: 2560, height: 1440, frameRate: 60, bitrateMbps: 14 }
}

const CODECS: VideoCodec[] = ['h264', 'vp8', 'vp9', 'av1', 'h265']

interface RemoteStream {
  sid: string
  identity: string
  source: Track.Source
  track: RemoteTrack
}

// O LiveKit não expõe o "sender" de forma tipada, mas ele existe e dá acesso às estatísticas brutas.
function getScreenShareSender(room: Room): RTCRtpSender | undefined {
  const publication = room.localParticipant.getTrackPublication(Track.Source.ScreenShare)
  const track = publication?.track as unknown as { sender?: RTCRtpSender } | undefined

  return track?.sender
}

interface ScreenShareSpikeProps {
  onClose: () => void
}

function ScreenShareSpike({ onClose }: ScreenShareSpikeProps) {
  const isElectron = Boolean(window.api?.screenShare)

  const roomRef = useRef<Room | null>(null)

  const [serverUrl, setServerUrl] = useState('ws://localhost:7880')
  const [tokenUrl, setTokenUrl] = useState('http://localhost:3001')
  const [identity, setIdentity] = useState(isElectron ? 'streamer' : 'viewer')
  const [roomName, setRoomName] = useState('spike')

  const [status, setStatus] = useState<ConnectionStatus>('idle')
  const [error, setError] = useState<string | null>(null)

  const [quality, setQuality] = useState<QualityKey>('1080p60')
  const [codec, setCodec] = useState<VideoCodec>('h265')
  const [bitrate, setBitrate] = useState(QUALITY_PRESETS['1080p60'].bitrateMbps)
  const [mode, setMode] = useState<ShareMode>('motion')
  const [shareAudio, setShareAudio] = useState(false)

  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isSharing, setIsSharing] = useState(false)

  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([])
  const [snapshot, setSnapshot] = useState<SenderSnapshot | null>(null)
  const [currentBitrate, setCurrentBitrate] = useState<number | null>(null)
  const [currentEncodeMs, setCurrentEncodeMs] = useState<number | null>(null)

  // Lê as estatísticas de envio uma vez por segundo enquanto há transmissão.
  useEffect(() => {
    if (!isSharing) return

    let previous: SenderSnapshot | null = null

    const timer = window.setInterval(async () => {
      const room = roomRef.current
      const sender = room ? getScreenShareSender(room) : undefined

      if (!sender) return

      const current = parseSenderReport(await sender.getStats())

      if (!current) return

      setCurrentBitrate(bitrateMbps(previous, current))
      setCurrentEncodeMs(encodeTimeMs(previous, current))
      setSnapshot(current)
      previous = current
    }, 1000)

    return () => window.clearInterval(timer)
  }, [isSharing])

  function resetLiveState() {
    setIsSharing(false)
    setRemoteStreams([])
    setSnapshot(null)
    setCurrentBitrate(null)
    setCurrentEncodeMs(null)
  }

  async function handleConnect() {
    setStatus('connecting')
    setError(null)

    try {
      const query = new URLSearchParams({ identity, room: roomName })
      const response = await fetch(`${tokenUrl}/token?${query.toString()}`)

      if (!response.ok) throw new Error(`O servidor de token respondeu ${response.status}`)

      const body = (await response.json()) as { token?: string }

      if (!body.token) throw new Error('A resposta não trouxe um token')

      // Sem adaptação automática: queremos sempre a qualidade máxima.
      const room = new Room({ adaptiveStream: false, dynacast: false })

      room.on(
        RoomEvent.TrackSubscribed,
        (
          track: RemoteTrack,
          publication: RemoteTrackPublication,
          participant: RemoteParticipant
        ) => {
          const isScreen =
            publication.source === Track.Source.ScreenShare ||
            publication.source === Track.Source.ScreenShareAudio

          if (!isScreen) return

          setRemoteStreams((current) => [
            ...current,
            {
              sid: publication.trackSid,
              identity: participant.identity,
              source: publication.source,
              track
            }
          ])
        }
      )

      room.on(
        RoomEvent.TrackUnsubscribed,
        (_track: RemoteTrack, publication: RemoteTrackPublication) => {
          setRemoteStreams((current) => current.filter((item) => item.sid !== publication.trackSid))
        }
      )

      room.on(RoomEvent.LocalTrackUnpublished, (publication: LocalTrackPublication) => {
        if (publication.source === Track.Source.ScreenShare) {
          setIsSharing(false)
          setSnapshot(null)
          setCurrentBitrate(null)
          setCurrentEncodeMs(null)
        }
      })

      room.on(RoomEvent.Disconnected, () => {
        roomRef.current = null
        resetLiveState()
        setStatus('idle')
      })

      await room.connect(serverUrl, body.token)

      roomRef.current = room
      setStatus('connected')
    } catch (reason) {
      setStatus('error')
      setError(reason instanceof Error ? reason.message : 'Falha ao conectar')
    }
  }

  async function handleDisconnect() {
    const room = roomRef.current

    roomRef.current = null
    resetLiveState()
    setStatus('idle')

    await room?.disconnect()
  }

  async function handleClose() {
    await handleDisconnect()
    onClose()
  }

  function handleQualityChange(next: QualityKey) {
    setQuality(next)
    setBitrate(QUALITY_PRESETS[next].bitrateMbps)
  }

  async function handleStartSharing(sourceId: string) {
    setIsPickerOpen(false)
    setError(null)

    const room = roomRef.current
    const screenShare = window.api?.screenShare

    if (!room || !screenShare) return

    const preset = QUALITY_PRESETS[quality]

    const captureOptions: ScreenShareCaptureOptions = {
      audio: shareAudio,
      contentHint: mode,
      resolution: { width: preset.width, height: preset.height, frameRate: preset.frameRate }
    }

    const publishOptions: TrackPublishOptions = {
      videoCodec: codec,
      // Uma única camada, para medir o envio sem interferência.
      simulcast: false,
      backupCodec: false,
      screenShareEncoding: {
        maxBitrate: Math.round(bitrate * 1_000_000),
        maxFramerate: preset.frameRate
      },
      // Jogo: preserva a fluidez e aceita perder nitidez. Apresentação: o contrário.
      degradationPreference: mode === 'motion' ? 'maintain-framerate' : 'maintain-resolution'
    }

    try {
      await screenShare.selectSource(sourceId)
      await room.localParticipant.setScreenShareEnabled(true, captureOptions, publishOptions)
      setIsSharing(true)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Falha ao compartilhar a tela')
    }
  }

  async function handleStopSharing() {
    await roomRef.current?.localParticipant.setScreenShareEnabled(false)

    setIsSharing(false)
    setSnapshot(null)
    setCurrentBitrate(null)
    setCurrentEncodeMs(null)
  }

  const isConnected = status === 'connected'
  const videoStreams = remoteStreams.filter((item) => item.source === Track.Source.ScreenShare)
  const audioStreams = remoteStreams.filter((item) => item.source === Track.Source.ScreenShareAudio)

  return (
    <div className="spike-overlay">
      <header className="spike-header">
        <h2>Spike: compartilhamento de tela</h2>
        <button className="spike-secondary" onClick={handleClose}>
          Fechar
        </button>
      </header>

      <section className="spike-panel">
        <h3>1. Conexão</h3>

        <div className="spike-form">
          <label>
            Servidor LiveKit
            <input value={serverUrl} onChange={(event) => setServerUrl(event.target.value)} />
          </label>

          <label>
            Servidor de token
            <input value={tokenUrl} onChange={(event) => setTokenUrl(event.target.value)} />
          </label>

          <label>
            Seu nome (único na sala)
            <input value={identity} onChange={(event) => setIdentity(event.target.value)} />
          </label>

          <label>
            Sala
            <input value={roomName} onChange={(event) => setRoomName(event.target.value)} />
          </label>
        </div>

        <div className="spike-row">
          {isConnected ? (
            <button onClick={handleDisconnect}>Desconectar</button>
          ) : (
            <button onClick={handleConnect} disabled={status === 'connecting' || !identity.trim()}>
              {status === 'connecting' ? 'Conectando...' : 'Conectar'}
            </button>
          )}

          <span className="spike-status">Estado: {status}</span>
        </div>

        {error && <p className="spike-error">{error}</p>}
      </section>

      <section className="spike-panel">
        <h3>2. Transmissão</h3>

        {!isElectron && (
          <p>Este navegador só assiste. Para compartilhar, use a janela do app Electron.</p>
        )}

        {isElectron && (
          <>
            <div className="spike-form">
              <label>
                Qualidade
                <select
                  value={quality}
                  onChange={(event) => handleQualityChange(event.target.value as QualityKey)}
                >
                  {Object.entries(QUALITY_PRESETS).map(([key, preset]) => (
                    <option key={key} value={key}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Codec
                <select
                  value={codec}
                  onChange={(event) => setCodec(event.target.value as VideoCodec)}
                >
                  {CODECS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Bitrate máximo (Mbps)
                <input
                  type="number"
                  min={1}
                  max={50}
                  step={0.5}
                  value={bitrate}
                  onChange={(event) => {
                    const value = Number(event.target.value)

                    if (Number.isFinite(value) && value > 0) setBitrate(value)
                  }}
                />
              </label>

              <label>
                Tipo de conteúdo
                <select value={mode} onChange={(event) => setMode(event.target.value as ShareMode)}>
                  <option value="motion">Jogo ou vídeo (prioriza fluidez)</option>
                  <option value="detail">Apresentação ou código (prioriza nitidez)</option>
                </select>
              </label>
            </div>

            <label className="spike-check">
              <input
                type="checkbox"
                checked={shareAudio}
                onChange={(event) => setShareAudio(event.target.checked)}
              />
              Compartilhar o áudio do sistema (no mesmo PC causa eco: veja o roteiro)
            </label>

            <div className="spike-row">
              {isSharing ? (
                <button onClick={handleStopSharing}>Parar de compartilhar</button>
              ) : (
                <button onClick={() => setIsPickerOpen(true)} disabled={!isConnected}>
                  Compartilhar tela...
                </button>
              )}
            </div>
          </>
        )}
      </section>

      {snapshot && (
        <section className="spike-panel">
          <h3>3. Estatísticas do envio</h3>

          <table className="spike-stats">
            <tbody>
              <tr>
                <td>Resolução enviada</td>
                <td>
                  {snapshot.width}×{snapshot.height}
                </td>
              </tr>

              <tr>
                <td>Quadros por segundo capturados (antes de codificar)</td>
                <td>{snapshot.captureFps !== null ? snapshot.captureFps.toFixed(0) : '...'}</td>
              </tr>
              <tr>
                <td>Quadros por segundo enviados</td>
                <td>{snapshot.fps.toFixed(0)}</td>
              </tr>
              <tr>
                <td>Tempo para codificar cada quadro (limite: 16,7 ms a 60 fps)</td>
                <td>{currentEncodeMs !== null ? `${currentEncodeMs.toFixed(1)} ms` : '...'}</td>
              </tr>

              <tr>
                <td>Bitrate real</td>
                <td>{currentBitrate !== null ? `${currentBitrate.toFixed(1)} Mbps` : '...'}</td>
              </tr>
              <tr>
                <td>Bitrate alvo do codificador</td>
                <td>
                  {snapshot.targetBitrateMbps !== null
                    ? `${snapshot.targetBitrateMbps.toFixed(1)} Mbps`
                    : 'desconhecido'}
                </td>
              </tr>
              <tr>
                <td>Limitação de qualidade</td>
                <td>{limitationLabel(snapshot.limitation)}</td>
              </tr>
              <tr>
                <td>Codec</td>
                <td>{snapshot.codec}</td>
              </tr>
              <tr>
                <td>Codificador</td>
                <td>
                  {snapshot.encoder} ({encoderKind(snapshot.encoder)})
                </td>
              </tr>
              <tr>
                <td>Latência de ida e volta</td>
                <td>{snapshot.rttMs !== null ? `${snapshot.rttMs.toFixed(0)} ms` : '...'}</td>
              </tr>
              <tr>
                <td>Pacotes perdidos</td>
                <td>{snapshot.packetsLost ?? '...'}</td>
              </tr>
            </tbody>
          </table>
        </section>
      )}

      <section className="spike-panel">
        <h3>4. Transmissões recebidas</h3>

        {videoStreams.length === 0 && <p>Nenhuma transmissão de outra pessoa na sala.</p>}

        <div className="spike-tiles">
          {videoStreams.map((item) => (
            <VideoTile key={item.sid} track={item.track} label={item.identity} />
          ))}
        </div>

        {audioStreams.map((item) => (
          <AudioTile key={item.sid} track={item.track} />
        ))}
      </section>

      {isPickerOpen && (
        <SourcePicker onSelect={handleStartSharing} onCancel={() => setIsPickerOpen(false)} />
      )}
    </div>
  )
}

export default ScreenShareSpike
