import './spike.css'
import { useState } from 'react'
import ScreenShareSpike from './ScreenShareSpike'

// Botão flutuante que só existe no modo de desenvolvimento.
function SpikeLauncher() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button className="spike-launcher" onClick={() => setIsOpen(true)}>
        Spike
      </button>

      {isOpen && <ScreenShareSpike onClose={() => setIsOpen(false)} />}
    </>
  )
}

export default SpikeLauncher
