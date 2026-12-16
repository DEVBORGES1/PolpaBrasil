import { useCallback, useEffect, useState } from 'react'
import { Sidebar, Topbar } from './components/Sidebar'
import { AlertasPage } from './pages/AlertasPage'
import { CategoriasPage } from './pages/CategoriasPage'
import { DashboardPage } from './pages/DashboardPage'
import { EstoquePage } from './pages/EstoquePage'
import { ProdutoDetalhePage } from './pages/ProdutoDetalhePage'
import { ProdutosPage } from './pages/ProdutosPage'
import { RelatoriosPage } from './pages/RelatoriosPage'
import { obterResumoEstoque } from './services/estoqueApi'
import { useRota } from './utils/rotas'
import './App.css'

export default function App() {
  const { pagina, params, produtoId, hash } = useRota()
  const [menuAberto, setMenuAberto] = useState(false)
  // Produtos com estoque baixo ou esgotados (contador da sidebar); null se indisponível.
  const [atencao, setAtencao] = useState<number | null>(null)
  const [versao, setVersao] = useState(0)

  // Atualiza o contador a cada navegação e sempre que uma página altera produtos.
  useEffect(() => {
    const controlador = new AbortController()
    obterResumoEstoque(controlador.signal)
      .then((r) => setAtencao(r.atencao))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setAtencao(null)
      })
    return () => controlador.abort()
  }, [hash, versao])

  const dadosAlterados = useCallback(() => setVersao((n) => n + 1), [])
  const fecharMenu = useCallback(() => setMenuAberto(false), [])

  const categoriaParam = Number(params.get('categoria'))
  const categoriaInicial = Number.isInteger(categoriaParam) && categoriaParam > 0 ? categoriaParam : null

  return (
    <div className="layout">
      <Sidebar aberta={menuAberto} onFechar={fecharMenu} paginaAtual={pagina} atencao={atencao} />

      <div className="layout__main">
        <Topbar onAbrirMenu={() => setMenuAberto(true)} atencao={atencao} />
        {pagina === 'dashboard' ? (
          <DashboardPage />
        ) : pagina === 'estoque' ? (
          <EstoquePage onAlterado={dadosAlterados} />
        ) : pagina === 'alertas' ? (
          <AlertasPage onAlterado={dadosAlterados} />
        ) : pagina === 'categorias' ? (
          <CategoriasPage />
        ) : pagina === 'relatorios' ? (
          <RelatoriosPage />
        ) : produtoId !== null ? (
          <ProdutoDetalhePage key={produtoId} produtoId={produtoId} onAlterado={dadosAlterados} />
        ) : (
          // A "key" remonta a página quando o link traz outra categoria.
          <ProdutosPage key={categoriaInicial ?? 'todas'} onAlterado={dadosAlterados} categoriaInicial={categoriaInicial} />
        )}
      </div>
    </div>
  )
}
