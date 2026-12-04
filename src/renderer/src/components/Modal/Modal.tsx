import './Modal.css'
import { useEffect, useId } from 'react'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
}

// Janela de diálogo: fecha com Esc, com o botão X ou clicando fora dela.
function Modal({ title, description, onClose, children }: ModalProps) {
  const titleId = useId()

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="modal-overlay" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="modal-close" onClick={onClose} aria-label="Fechar" type="button">
          <X size={18} aria-hidden="true" />
        </button>

        <h2 id={titleId}>{title}</h2>

        {description && <p className="modal-description">{description}</p>}

        {children}
      </div>
    </div>
  )
}

export default Modal
