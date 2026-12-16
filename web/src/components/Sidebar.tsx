import { useEffect } from 'react'
import { IconeCaixa, IconeFechar, IconeMenu, Logo } from './Icones'

interface Props {
  /** Menu aberto como gaveta (telas menores). */
  aberta: boolean
  onFechar: () => void
}

export function Sidebar({ aberta, onFechar }: Props) {
  useEffect(() => {
    if (!aberta) return
    const aoTeclar = (e: KeyboardEvent) => e.key === 'Escape' && onFechar()
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [aberta, onFechar])

  return (
    <>
      <div className={`sidebar-backdrop${aberta ? ' is-open' : ''}`} onClick={onFechar} aria-hidden="true" />
      <aside className={`sidebar${aberta ? ' is-open' : ''}`} aria-label="Menu principal">
        <div className="sidebar__brand">
          <Logo />
          <div className="sidebar__brand-text">
            <span className="sidebar__name">Gestão de Produtos</span>
            <span className="sidebar__tagline">Painel administrativo</span>
          </div>
          <button type="button" className="icon-btn sidebar__close" onClick={onFechar} aria-label="Fechar menu">
            <IconeFechar />
          </button>
        </div>

        <nav className="sidebar__nav">
          <span className="sidebar__section">Catálogo</span>
          <a href="#produtos" className="sidebar__link is-active" aria-current="page" onClick={onFechar}>
            <IconeCaixa />
            Produtos
          </a>
        </nav>

        <div className="sidebar__footer">
          <span className="sidebar__dot" aria-hidden="true" />
          Gestão de Produtos · v1.0
        </div>
      </aside>
    </>
  )
}

/** Barra superior exibida no lugar da sidebar em telas menores. */
export function Topbar({ onAbrirMenu }: { onAbrirMenu: () => void }) {
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <Logo tamanho={28} />
        <span>Gestão de Produtos</span>
      </div>
      <button type="button" className="icon-btn topbar__menu" onClick={onAbrirMenu} aria-label="Abrir menu">
        <IconeMenu />
      </button>
    </header>
  )
}
