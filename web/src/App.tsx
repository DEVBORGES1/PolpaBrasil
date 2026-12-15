import { useCallback, useEffect, useState } from 'react'
import { Header } from './components/Header'
import { ProdutoForm } from './components/ProdutoForm'
import { ProdutoTabela } from './components/ProdutoTabela'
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

  // Espera o usuário parar de digitar antes de consultar a API.
  useEffect(() => {
    const id = setTimeout(() => setTermo(busca), 300)
    return () => clearTimeout(id)
  }, [busca])

  useEffect(() => {
    const controlador = new AbortController()
    setCarregando(true)
    setErro('')
    listarProdutos(termo, controlador.signal)
      .then((dados) => {
        setProdutos(dados)
        setCarregando(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os produtos.')
        setProdutos([])
        setCarregando(false)
      })
    return () => controlador.abort() // descarta respostas antigas
  }, [termo, recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fecharFormulario = useCallback(() => setFormulario(undefined), [])

  async function salvar(dados: ProdutoEntrada) {
    if (formulario) await atualizarProduto(formulario.id, dados)
    else await criarProduto(dados)
    setSucesso(formulario ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.')
    setFormulario(undefined)
    setRecarregar((n) => n + 1)
  }

  return (
    <>
      <Header />
      <main className="container">
        <div className="toolbar">
          <input
            type="search"
            className="search"
            placeholder="Buscar produto por nome…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            aria-label="Buscar produto por nome"
          />
          <button type="button" className="btn btn--primary" onClick={() => setFormulario(null)}>
            + Novo produto
          </button>
        </div>

        {sucesso && <div className="alert alert--success" role="status">{sucesso}</div>}
        {erro && (
          <div className="alert alert--error" role="alert">
            <span>{erro}</span>
            <button type="button" className="btn btn--ghost" onClick={() => setRecarregar((n) => n + 1)}>
              Tentar novamente
            </button>
          </div>
        )}

        <section className="card" aria-busy={carregando}>
          {carregando ? (
            <div className="state"><span className="spinner" aria-hidden="true" /> Carregando produtos…</div>
          ) : produtos.length === 0 && !erro ? (
            <div className="state">
              {termo.trim() ? 'Nenhum produto encontrado para essa busca.' : 'Nenhum produto cadastrado ainda.'}
            </div>
          ) : (
            produtos.length > 0 && <ProdutoTabela produtos={produtos} onEditar={setFormulario} />
          )}
        </section>
      </main>

      {formulario !== undefined && (
        <ProdutoForm
          key={formulario?.id ?? 'novo'}
          produto={formulario ?? undefined}
          onSalvar={salvar}
          onCancelar={fecharFormulario}
        />
      )}
    </>
  )
}
