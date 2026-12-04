import { useState } from 'react'
import type { FormEvent } from 'react'
import Modal from '../Modal/Modal'
import type { ManagedItem } from '../../types/chat'

interface ManageItemModalProps {
  item: ManagedItem
  onClose: () => void
  onConfirm: (newName: string | null) => void
}

function ManageItemModal({ item, onClose, onConfirm }: ManageItemModalProps) {
  const [name, setName] = useState(item.name)

  const isRenaming = item.action === 'rename'
  const targetLabel = item.target === 'server' ? 'servidor' : 'canal'

  function handleSubmit(event: FormEvent) {
    event.preventDefault()

    if (isRenaming && !name.trim()) return

    onConfirm(isRenaming ? name.trim() : null)
  }

  if (isRenaming) {
    return (
      <Modal title={`Renomear ${targetLabel}`} onClose={onClose}>
        <form onSubmit={handleSubmit}>
          <div className="field">
            <label className="field-label" htmlFor="manage-item-name">
              Novo nome
            </label>

            <input
              id="manage-item-name"
              className="field-input"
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
              Salvar
            </button>
          </div>
        </form>
      </Modal>
    )
  }

  return (
    <Modal
      title={`Excluir ${targetLabel}`}
      description={`Tem certeza de que deseja excluir "${item.name}"? Essa ação não poderá ser desfeita.`}
      onClose={onClose}
    >
      <div className="modal-actions">
        {/* Em ações destrutivas, o foco começa em Cancelar para evitar exclusões sem querer. */}
        <button type="button" className="btn btn-secondary" onClick={onClose} autoFocus>
          Cancelar
        </button>

        <button type="button" className="btn btn-danger" onClick={handleSubmit}>
          Excluir
        </button>
      </div>
    </Modal>
  )
}

export default ManageItemModal
