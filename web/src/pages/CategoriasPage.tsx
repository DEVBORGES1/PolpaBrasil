import { useCallback, useEffect, useState } from 'react'
import { CategoriaForm } from '../components/CategoriaForm'
import { IconeAlerta, IconeEditar, IconeMais, IconeRecarregar, IconeTag } from '../components/Icones'
import { Toast } from '../components/Toast'
import { atualizarCategoria, criarCategoria, listarCategorias } from '../services/categoriasApi'
import { ApiError } from '../services/http'
import type { Categoria, CategoriaEntrada } from '../types'
import { formatarData } from '../utils/formatar'
import { link } from '../utils/rotas'

// undefined = fechado; null = nova categoria; Categoria = edição
type Formulario = undefined | null | Categoria

export function CategoriasPage() {
  const [categorias, setCategorias] = useState<Categoria[] | null>(null)
  const [erro, setErro] = useState('')
  const [formulario, setFormulario] = useState<Formulario>(undefined)
  const [sucesso, setSucesso] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setErro('')
    listarCategorias(controlador.signal)
      .then(setCategorias)
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar as categorias.')
      })
    return () => controlador.abort()
  }, [recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fechar = useCallback(() => setFormulario(undefined), [])

  async function salvar(dados: CategoriaEntrada) {
    if (formulario) await atualizarCategoria(formulario.id, dados)
    else await criarCategoria(dados)
    setSucesso(
      formulario ? `Categoria “${dados.nome}” atualizada com sucesso.` : `Categoria “${dados.nome}” criada com sucesso.`,
    )
    setFormulario(undefined)
    setRecarregar((n) => n + 1)
  }

  const carregando = categorias === null && !erro

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Categorias</h1>
          <p className="page-header__subtitle">Organize seus produtos em categorias.</p>
        </div>
        <button type="button" className="btn btn--primary btn--lg" onClick={() => setFormulario(null)}>
          <IconeMais tamanho={16} />
          Nova categoria
        </button>
      </header>

      <div aria-busy={carregando}>
        {carregando ? (
          <div className="cards" role="status" aria-label="Carregando categorias">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="card-categoria" key={i} aria-hidden="true">
                <span className="skeleton" style={{ width: '55%' }} />
                <span className="skeleton skeleton--text" />
                <span className="skeleton" style={{ width: '35%' }} />
              </div>
            ))}
          </div>
        ) : erro ? (
          <section className="panel">
            <div className="empty empty--error" role="alert">
              <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
              <h3 className="empty__title">Não foi possível carregar as categorias</h3>
              <p className="empty__text">{erro}</p>
              <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
                <IconeRecarregar tamanho={15} />
                Tentar novamente
              </button>
            </div>
          </section>
        ) : (
          <ul className="cards">
            {(categorias ?? []).map((c) => (
              <li className="card-categoria" key={c.id}>
                <div className="card-categoria__head">
                  <span className="card-categoria__icon"><IconeTag tamanho={18} /></span>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => setFormulario(c)}
                    aria-label={`Editar categoria ${c.nome}`}
                  >
                    <IconeEditar tamanho={14} />
                    Editar
                  </button>
                </div>
                <h2 className="card-categoria__nome">{c.nome}</h2>
                <p className="card-categoria__desc">{c.descricao ?? 'Sem descrição.'}</p>
                <div className="card-categoria__foot">
                  {c.quantidade_produtos > 0 ? (
                    <a className="card-categoria__link" href={link('produtos', { categoria: c.id })}>
                      {c.quantidade_produtos} {c.quantidade_produtos === 1 ? 'produto' : 'produtos'} →
                    </a>
                  ) : (
                    <span className="card-categoria__vazio">Nenhum produto</span>
                  )}
                  <span className="card-categoria__data">Criada em {formatarData(c.data_criacao)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {formulario !== undefined && (
        <CategoriaForm key={formulario?.id ?? 'nova'} categoria={formulario ?? undefined} onSalvar={salvar} onCancelar={fechar} />
      )}
      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </main>
  )
}
