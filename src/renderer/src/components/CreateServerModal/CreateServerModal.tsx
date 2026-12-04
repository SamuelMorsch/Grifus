import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'

interface CreateServerModalProps {
  onClose: () => void
  onCreate: (name: string) => void
}

function CreateServerModal({ onClose, onCreate }: CreateServerModalProps) {
  const [name, setName] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!name.trim()) return

    onCreate(name.trim())
  }

  return (
    <Modal
      title="Crie seu servidor"
      description="Dê um nome para seu novo espaço e comece a reunir sua comunidade."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label className="field-label" htmlFor="server-name">
            Nome do servidor
          </label>

          <input
            id="server-name"
            className="field-input"
            type="text"
            placeholder="Meu servidor"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
            maxLength={50}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>

          <button type="submit" className="btn btn-primary" disabled={!name.trim()}>
            Criar servidor
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default CreateServerModal
