import { useCallback, useEffect, useState } from 'react'
import { Indicadores } from './components/Indicadores'
import { IconeAlerta, IconeBusca, IconeCaixa, IconeFechar, IconeMais, IconeRecarregar } from './components/Icones'
import { ProdutoForm } from './components/ProdutoForm'
import { ProdutoTabela, TabelaCarregando } from './components/ProdutoTabela'
import { Sidebar, Topbar } from './components/Sidebar'
import { Toast } from './components/Toast'
import { ApiError, atualizarProduto, criarProduto, listarProdutos } from './services/produtosApi'
import type { Produto, ProdutoEntrada } from './types'
import './App.css'

// undefined = formulário fechado; null = novo produto; Produto = edição
type Formulario = undefined | null | Produto

export default function App() {
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [busca, setBusca] = useState('')
  const [termo, setTermo] = useState('') // busca já aplicada (com debounce)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [formulario, setFormulario] = useState<Formulario>(undefined)
  const [recarregar, setRecarregar] = useState(0)
  const [menuAberto, setMenuAberto] = useState(false)
  // Todos os produtos (sem filtro), base dos indicadores; null enquanto carrega.
  const [todos, setTodos] = useState<Produto[] | null>(null)
  const [erroIndicadores, setErroIndicadores] = useState(false)

  const buscando = termo.trim() !== ''

  // Espera o usuário parar de digitar antes de consultar a API.
  useEffect(() => {
    const id = setTimeout(() => setTermo(busca), 300)
    return () => clearTimeout(id)
  }, [busca])

  // Listagem da tabela: GET /produtos?q=
  useEffect(() => {
    const controlador = new AbortController()
    setCarregando(true)
    setErro('')
    if (!termo.trim()) setErroIndicadores(false)
    listarProdutos(termo, controlador.signal)
      .then((dados) => {
        setProdutos(dados)
        // Sem busca, a própria listagem já traz todos os produtos para os indicadores.
        if (!termo.trim()) {
          setTodos(dados)
          setErroIndicadores(false)
        }
        setCarregando(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os produtos.')
        setProdutos([])
        if (!termo.trim()) setErroIndicadores(true)
        setCarregando(false)
      })
    return () => controlador.abort() // descarta respostas antigas
  }, [termo, recarregar])

  // Com uma busca ativa, os indicadores continuam refletindo todo o catálogo.
  useEffect(() => {
    if (!buscando) return
    const controlador = new AbortController()
    listarProdutos('', controlador.signal)
      .then((dados) => {
        setTodos(dados)
        setErroIndicadores(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErroIndicadores(true)
      })
    return () => controlador.abort()
  }, [buscando, recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fecharFormulario = useCallback(() => setFormulario(undefined), [])
  const fecharMenu = useCallback(() => setMenuAberto(false), [])

  async function salvar(dados: ProdutoEntrada) {
    if (formulario) await atualizarProduto(formulario.id, dados)
    else await criarProduto(dados)
    setSucesso(
      formulario ? `“${dados.nome}” foi atualizado com sucesso.` : `“${dados.nome}” foi cadastrado com sucesso.`,
    )
    setFormulario(undefined)
    setRecarregar((n) => n + 1)
  }

  const quantidade = produtos.length
  const rotuloQuantidade = carregando
    ? 'Carregando…'
    : buscando
      ? `${quantidade} ${quantidade === 1 ? 'produto encontrado' : 'produtos encontrados'}`
      : `${quantidade} ${quantidade === 1 ? 'produto' : 'produtos'}`

  return (
    <div className="layout">
      <Sidebar aberta={menuAberto} onFechar={fecharMenu} />

      <div className="layout__main">
        <Topbar onAbrirMenu={() => setMenuAberto(true)} />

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
                buscando ? (
                  <div className="empty">
                    <span className="empty__icon"><IconeBusca tamanho={22} /></span>
                    <h3 className="empty__title">Nenhum resultado para “{termo.trim()}”</h3>
                    <p className="empty__text">Verifique a grafia ou tente buscar por outro nome.</p>
                    <button type="button" className="btn btn--secondary" onClick={() => setBusca('')}>
                      Limpar busca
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
                <ProdutoTabela produtos={produtos} onEditar={setFormulario} />
              )}
            </div>
          </section>
        </main>
      </div>

      {formulario !== undefined && (
        <ProdutoForm
          key={formulario?.id ?? 'novo'}
          produto={formulario ?? undefined}
          onSalvar={salvar}
          onCancelar={fecharFormulario}
        />
      )}

      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </div>
  )
}
