import { useCallback, useEffect, useState } from 'react'
import { Sidebar, Topbar } from './components/Sidebar'
import { AlertasPage } from './pages/AlertasPage'
import { ProdutosPage } from './pages/ProdutosPage'
import { obterResumoEstoque } from './services/estoqueApi'
import { useRota } from './utils/rotas'
import './App.css'

export default function App() {
  const pagina = useRota()
  const [menuAberto, setMenuAberto] = useState(false)
  // Produtos com estoque baixo ou esgotados (contador da sidebar); null se indisponível.
  const [atencao, setAtencao] = useState<number | null>(null)
  const [versao, setVersao] = useState(0)

  // Atualiza o contador ao navegar e sempre que uma página altera produtos.
  useEffect(() => {
    const controlador = new AbortController()
    obterResumoEstoque(controlador.signal)
      .then((r) => setAtencao(r.atencao))
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setAtencao(null)
      })
    return () => controlador.abort()
  }, [pagina, versao])

  const dadosAlterados = useCallback(() => setVersao((n) => n + 1), [])
  const fecharMenu = useCallback(() => setMenuAberto(false), [])

  return (
    <div className="layout">
      <Sidebar aberta={menuAberto} onFechar={fecharMenu} paginaAtual={pagina} atencao={atencao} />

      <div className="layout__main">
        <Topbar onAbrirMenu={() => setMenuAberto(true)} atencao={atencao} />
        {pagina === 'alertas' ? (
          <AlertasPage onAlterado={dadosAlterados} />
        ) : (
          <ProdutosPage onAlterado={dadosAlterados} />
        )}
      </div>
    </div>
  )
}
