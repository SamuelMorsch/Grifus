import { useEffect, useState } from 'react'

interface SourcePickerProps {
  onSelect: (sourceId: string) => void
  onCancel: () => void
}

// Seletor de tela ou janela, feito por nós porque o Electron não traz um pronto.
function SourcePicker({ onSelect, onCancel }: SourcePickerProps) {
  const screenShare = window.api?.screenShare

  const [sources, setSources] = useState<ScreenSourceInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!screenShare) return

    let isCancelled = false

    screenShare
      .listSources()
      .then((list) => {
        if (!isCancelled) setSources(list)
      })
      .catch((reason: unknown) => {
        if (!isCancelled) {
          setError(reason instanceof Error ? reason.message : 'Falha ao listar as telas')
        }
      })

    return () => {
      isCancelled = true
    }
  }, [screenShare])

  function renderSources(list: ScreenSourceInfo[]) {
    return (
      <div className="spike-picker-grid">
        {list.map((source) => (
          <button key={source.id} className="spike-source" onClick={() => onSelect(source.id)}>
            <img src={source.thumbnail} alt="" />
            <span>{source.name}</span>
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="spike-picker-overlay" onClick={onCancel}>
      <div className="spike-picker" onClick={(event) => event.stopPropagation()}>
        <h3>Escolha o que compartilhar</h3>

        {!screenShare && (
          <p>
            Compartilhar só funciona no app Electron. Este navegador serve apenas para assistir.
          </p>
        )}

        {error && <p className="spike-error">{error}</p>}

        {screenShare && !sources && !error && <p>Carregando...</p>}

        {sources && (
          <>
            <h4>Telas</h4>
            {renderSources(sources.filter((source) => source.type === 'screen'))}

            <h4>Janelas</h4>
            {renderSources(sources.filter((source) => source.type === 'window'))}
          </>
        )}

        <button className="spike-secondary" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </div>
  )
}

export default SourcePicker
