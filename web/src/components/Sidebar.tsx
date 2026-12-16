import { useEffect } from 'react'
import type { ReactNode } from 'react'
import type { Pagina } from '../utils/rotas'
import { link } from '../utils/rotas'
import { IconeCaixa, IconeFechar, IconeGrade, IconeGrafico, IconeLista, IconeMenu, IconeTag, IconeTriangulo, Logo } from './Icones'

interface Props {
  /** Menu aberto como gaveta (telas menores). */
  aberta: boolean
  onFechar: () => void
  paginaAtual: Pagina
  /** Produtos com estoque baixo ou esgotados; null enquanto carrega ou se falhou. */
  atencao: number | null
}

interface Item {
  pagina: Pagina
  rotulo: string
  icone: ReactNode
}

// Só entram no menu páginas que existem.
const GRUPOS: { titulo: string; itens: Item[] }[] = [
  {
    titulo: 'Visão geral',
    itens: [
      { pagina: 'dashboard', rotulo: 'Dashboard', icone: <IconeGrade /> },
      { pagina: 'produtos', rotulo: 'Produtos', icone: <IconeCaixa /> },
      { pagina: 'categorias', rotulo: 'Categorias', icone: <IconeTag /> },
    ],
  },
  {
    titulo: 'Estoque',
    itens: [
      { pagina: 'estoque', rotulo: 'Controle de estoque', icone: <IconeLista /> },
      { pagina: 'alertas', rotulo: 'Alertas de estoque', icone: <IconeTriangulo /> },
    ],
  },
  { titulo: 'Análises', itens: [{ pagina: 'relatorios', rotulo: 'Relatórios', icone: <IconeGrafico /> }] },
]

export function Sidebar({ aberta, onFechar, paginaAtual, atencao }: Props) {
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
            <span className="sidebar__tagline">Produtos e estoque</span>
          </div>
          <button type="button" className="icon-btn sidebar__close" onClick={onFechar} aria-label="Fechar menu">
            <IconeFechar />
          </button>
        </div>

        <nav className="sidebar__nav">
          {GRUPOS.map((grupo) => (
            <div className="sidebar__group" key={grupo.titulo}>
              <span className="sidebar__section">{grupo.titulo}</span>
              {grupo.itens.map((item) => {
                const ativo = item.pagina === paginaAtual
                const mostrarContador = item.pagina === 'alertas' && atencao !== null && atencao > 0
                return (
                  <a
                    key={item.pagina}
                    href={link(item.pagina)}
                    className={`sidebar__link${ativo ? ' is-active' : ''}`}
                    aria-current={ativo ? 'page' : undefined}
                    onClick={onFechar}
                  >
                    {item.icone}
                    {item.rotulo}
                    {mostrarContador && (
                      <span className="sidebar__count" aria-label={`${atencao} produtos precisam de atenção`}>
                        {atencao}
                      </span>
                    )}
                  </a>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar__footer">
          <span className="sidebar__dot" aria-hidden="true" />
          Gestão de Produtos · v2.0
        </div>
      </aside>
    </>
  )
}

/** Barra superior exibida no lugar da sidebar em telas menores. */
export function Topbar({ onAbrirMenu, atencao }: { onAbrirMenu: () => void; atencao: number | null }) {
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <Logo tamanho={28} />
        <span>Gestão de Produtos</span>
      </div>
      <button
        type="button"
        className="icon-btn topbar__menu"
        onClick={onAbrirMenu}
        aria-label={atencao ? `Abrir menu (${atencao} alertas de estoque)` : 'Abrir menu'}
      >
        <IconeMenu />
        {atencao ? <span className="topbar__dot" aria-hidden="true" /> : null}
      </button>
    </header>
  )
}
