import './TitleBar.css'

// Barra de título própria, no lugar da barra branca do Windows.
// Só existe no app Electron; no navegador (usado para testes) a janela já tem a sua.
function TitleBar() {
  if (!window.api) return null

  return (
    <div className="title-bar">
      <span className="title-bar-name">Grifus</span>
    </div>
  )
}

export default TitleBar
