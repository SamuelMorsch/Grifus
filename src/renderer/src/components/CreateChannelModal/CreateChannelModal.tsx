import { useState } from 'react'
import type { FormEvent } from 'react'
import { Hash, Volume2 } from 'lucide-react'
import Modal from '../Modal/Modal'
import type { ChannelType } from '../../types/chat'

interface CreateChannelModalProps {
  type: ChannelType
  onClose: () => void
  onCreate: (name: string, type: ChannelType) => void
}

function CreateChannelModal({ type, onClose, onCreate }: CreateChannelModalProps) {
  const [name, setName] = useState('')

  const isTextChannel = type === 'text'
  const TypeIcon = isTextChannel ? Hash : Volume2

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) return

    onCreate(name.trim(), type)
  }

  return (
    <Modal
      title="Criar canal"
      description="Crie um novo canal para organizar as conversas do servidor."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="field">
          <span className="field-label">Tipo de canal</span>

          <div className="field-static">
            <TypeIcon size={16} aria-hidden="true" />
            {isTextChannel ? 'Canal de texto' : 'Canal de voz'}
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="channel-name">
            Nome do canal
          </label>

          <input
            id="channel-name"
            className="field-input"
            type="text"
            placeholder={isTextChannel ? 'novo-canal' : 'nova-sala'}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={50}
            autoFocus
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>

          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            Criar canal
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default CreateChannelModal
