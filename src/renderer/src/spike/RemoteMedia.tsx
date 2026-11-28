import { useEffect, useRef, useState } from 'react'
import type { RemoteTrack } from 'livekit-client'

interface VideoTileProps {
  track: RemoteTrack
  label: string
}

// Mostra uma transmissão de tela recebida e mede quantos quadros chegam de fato.
export function VideoTile({ track, label }: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [info, setInfo] = useState('Aguardando vídeo...')

  useEffect(() => {
    const element = videoRef.current

    if (!element) return

    track.attach(element)

    let previousFrames = 0
    let previousTime = performance.now()

    const timer = window.setInterval(() => {
      const quality = element.getVideoPlaybackQuality()
      const now = performance.now()
      const fps = ((quality.totalVideoFrames - previousFrames) * 1000) / (now - previousTime)

      previousFrames = quality.totalVideoFrames
      previousTime = now

      setInfo(
        `${element.videoWidth}×${element.videoHeight} · ${fps.toFixed(0)} fps exibidos · ` +
          `${quality.droppedVideoFrames} quadros descartados`
      )
    }, 1000)

    return () => {
      window.clearInterval(timer)
      track.detach(element)
    }
  }, [track])

  function toggleFullscreen() {
    const element = videoRef.current

    if (!element) return

    if (document.fullscreenElement) void document.exitFullscreen()
    else void element.requestFullscreen()
  }

  return (
    <figure className="spike-tile">
      <video ref={videoRef} autoPlay playsInline muted onDoubleClick={toggleFullscreen} />
      <figcaption>
        <strong>{label}</strong>
        <span>{info}</span>
      </figcaption>
    </figure>
  )
}

interface AudioTileProps {
  track: RemoteTrack
}

// Toca o áudio do sistema que acompanha a transmissão (não aparece na tela).
export function AudioTile({ track }: AudioTileProps) {
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    const element = audioRef.current

    if (!element) return

    track.attach(element)

    return () => {
      track.detach(element)
    }
  }, [track])

  return <audio ref={audioRef} autoPlay />
}
