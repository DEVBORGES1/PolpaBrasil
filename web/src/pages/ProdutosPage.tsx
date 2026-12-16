import { useCallback, useEffect, useState } from 'react'
import { IconeAlerta, IconeBusca, IconeCaixa, IconeFechar, IconeMais, IconeRecarregar } from '../components/Icones'
import { ConfirmarExclusao } from '../components/ConfirmarExclusao'
import { Indicadores } from '../components/Indicadores'
import { ProdutoForm } from '../components/ProdutoForm'
import { ProdutoTabela, TabelaCarregando } from '../components/ProdutoTabela'
import { Toast } from '../components/Toast'
import { useCategorias } from '../hooks/useCategorias'
import { ApiError, atualizarProduto, criarProduto, excluirProduto, listarProdutos } from '../services/produtosApi'
import type { Produto, ProdutoEntrada } from '../types'

// undefined = formulário fechado; null = novo produto; Produto = edição
type Formulario = undefined | null | Produto

interface Props {
  /** Chamado depois de criar ou editar, para atualizar o contador de alertas da sidebar. */
  onAlterado: () => void
  /** Categoria pré-selecionada (vem do link "N produtos" da página de categorias). */
  categoriaInicial?: number | null
}

export function ProdutosPage({ onAlterado, categoriaInicial = null }: Props) {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [busca, setBusca] = useState('')
  const [termo, setTermo] = useState('') // busca já aplicada (com debounce)
  const [categoriaId, setCategoriaId] = useState<number | null>(categoriaInicial)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [formulario, setFormulario] = useState<Formulario>(undefined)
  const [recarregar, setRecarregar] = useState(0)
  const [excluindo, setExcluindo] = useState<Produto | undefined>(undefined)
  // Todos os produtos (sem filtro), base dos indicadores; null enquanto carrega.
  const [todos, setTodos] = useState<Produto[] | null>(null)
  const [erroIndicadores, setErroIndicadores] = useState(false)
  const { categorias } = useCategorias()

  const buscando = termo.trim() !== ''
  const filtrando = buscando || categoriaId !== null
  const nomeCategoria = categorias.find((c) => c.id === categoriaId)?.nome

  // Espera o usuário parar de digitar antes de consultar a API.
  useEffect(() => {
    const id = setTimeout(() => setTermo(busca), 300)
    return () => clearTimeout(id)
  }, [busca])

  // Listagem da tabela: GET /produtos?q=&categoria_id=
  useEffect(() => {
    const controlador = new AbortController()
    const semFiltro = !termo.trim() && categoriaId === null
    setCarregando(true)
    setErro('')
    if (semFiltro) setErroIndicadores(false)
    listarProdutos({ q: termo, categoriaId }, controlador.signal)
      .then((dados) => {
        setProdutos(dados)
        // Sem filtro, a própria listagem já traz todos os produtos para os indicadores.
        if (semFiltro) {
          setTodos(dados)
          setErroIndicadores(false)
        }
        setCarregando(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os produtos.')
        setProdutos([])
        if (semFiltro) setErroIndicadores(true)
        setCarregando(false)
      })
    return () => controlador.abort() // descarta respostas antigas
  }, [termo, categoriaId, recarregar])

  // Com filtro ativo, os indicadores continuam refletindo todo o catálogo.
  useEffect(() => {
    if (!filtrando) return
    const controlador = new AbortController()
    listarProdutos({}, controlador.signal)
      .then((dados) => {
        setTodos(dados)
        setErroIndicadores(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErroIndicadores(true)
      })
    return () => controlador.abort()
  }, [filtrando, recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fecharFormulario = useCallback(() => setFormulario(undefined), [])

  async function salvar(dados: ProdutoEntrada) {
    if (formulario) await atualizarProduto(formulario.id, dados)
    else await criarProduto(dados)
    setSucesso(
      formulario ? `“${dados.nome}” foi atualizado com sucesso.` : `“${dados.nome}” foi cadastrado com sucesso.`,
    )
    setFormulario(undefined)
    setRecarregar((n) => n + 1)
    onAlterado()
  }

  async function excluir() {
    if (!excluindo) return
    await excluirProduto(excluindo.id)
    setSucesso(`“${excluindo.nome}” foi excluído.`)
    setExcluindo(undefined)
    setRecarregar((n) => n + 1)
    onAlterado()
  }

  function limparFiltros() {
    setBusca('')
    setCategoriaId(null)
  }

  const quantidade = produtos.length
  const rotuloQuantidade = carregando
    ? 'Carregando…'
    : filtrando
      ? `${quantidade} ${quantidade === 1 ? 'produto encontrado' : 'produtos encontrados'}`
      : `${quantidade} ${quantidade === 1 ? 'produto' : 'produtos'}`

  return (
    <main className="page" id="produtos">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Produtos</h1>
          <p className="page-header__subtitle">Gerencie e acompanhe seus produtos cadastrados.</p>
        </div>
        <button type="button" className="btn btn--primary btn--lg" onClick={() => setFormulario(null)}>
          <IconeMais tamanho={16} />
          Novo produto
        </button>
      </header>

      <Indicadores produtos={todos} erro={erroIndicadores} />

      <section className="panel" aria-labelledby="lista-titulo">
        <div className="panel__header">
          <div className="panel__heading">
            <h2 className="panel__title" id="lista-titulo">Todos os produtos</h2>
            {!erro && <span className="panel__count" aria-live="polite">{rotuloQuantidade}</span>}
          </div>
          <div className="filters">
            <select
              className="input select filters__categoria"
              value={categoriaId ?? ''}
              onChange={(e) => setCategoriaId(e.target.value ? Number(e.target.value) : null)}
              aria-label="Filtrar por categoria"
            >
              <option value="">Todas as categorias</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
            <div className="search">
              <IconeBusca tamanho={16} className="search__icon" />
              <input
                type="search"
                className="input search__input"
                placeholder="Buscar por nome…"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => e.key === 'Escape' && setBusca('')}
                aria-label="Buscar produto por nome"
              />
              {busca && (
                <button
                  type="button"
                  className="icon-btn icon-btn--sm search__clear"
                  onClick={() => setBusca('')}
                  aria-label="Limpar busca"
                >
                  <IconeFechar tamanho={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div aria-busy={carregando}>
          {carregando ? (
            <TabelaCarregando />
          ) : erro ? (
            <div className="empty empty--error" role="alert">
              <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
              <h3 className="empty__title">Não foi possível carregar os produtos</h3>
              <p className="empty__text">{erro}</p>
              <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
                <IconeRecarregar tamanho={15} />
                Tentar novamente
              </button>
            </div>
          ) : produtos.length === 0 ? (
            filtrando ? (
              <div className="empty">
                <span className="empty__icon"><IconeBusca tamanho={22} /></span>
                <h3 className="empty__title">
                  {buscando ? `Nenhum resultado para “${termo.trim()}”` : 'Nenhum produto nesta categoria'}
                  {buscando && nomeCategoria ? ` em ${nomeCategoria}` : ''}
                </h3>
                <p className="empty__text">Verifique a grafia ou ajuste os filtros.</p>
                <button type="button" className="btn btn--secondary" onClick={limparFiltros}>
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="empty">
                <span className="empty__icon"><IconeCaixa tamanho={22} /></span>
                <h3 className="empty__title">Nenhum produto cadastrado</h3>
                <p className="empty__text">Cadastre o primeiro produto para começar a acompanhar seu catálogo.</p>
                <button type="button" className="btn btn--primary" onClick={() => setFormulario(null)}>
                  <IconeMais tamanho={16} />
                  Novo produto
                </button>
              </div>
            )
          ) : (
            <ProdutoTabela produtos={produtos} onEditar={setFormulario} onExcluir={setExcluindo} />
          )}
        </div>
      </section>

      {formulario !== undefined && (
        <ProdutoForm
          key={formulario?.id ?? 'novo'}
          produto={formulario ?? undefined}
          onSalvar={salvar}
          onCancelar={fecharFormulario}
        />
      )}

      {excluindo && (
        <ConfirmarExclusao produto={excluindo} onConfirmar={excluir} onCancelar={() => setExcluindo(undefined)} />
      )}

      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </main>
  )
}
