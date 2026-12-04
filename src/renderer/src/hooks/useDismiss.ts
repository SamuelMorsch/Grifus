import { useEffect } from 'react'
import type { RefObject } from 'react'

// Fecha menus e janelas flutuantes ao clicar fora deles ou apertar Esc.
export function useDismiss(
  isOpen: boolean,
  onDismiss: () => void,
  ref: RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) onDismiss()
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onDismiss()
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onDismiss, ref])
}
