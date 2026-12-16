import { useEffect, useState } from 'react'
import { CartaoKpi } from '../components/CartaoKpi'
import { RoscaSituacao } from '../components/Graficos'
import { IconeAlerta, IconeBloqueado, IconeCaixa, IconeCheck, IconeRecarregar, IconeTriangulo } from '../components/Icones'
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { obterAlertas } from '../services/estoqueApi'
import { ApiError } from '../services/produtosApi'
import { obterRelatorio } from '../services/relatoriosApi'
import type { AlertasEstoque, RelatorioResumo } from '../types'
import { formatarPreco, inteiro } from '../utils/formatar'
import { link, linkProduto } from '../utils/rotas'

const LIMITE_ATENCAO = 5

export function DashboardPage() {
  const [relatorio, setRelatorio] = useState<RelatorioResumo | null>(null)
  const [alertas, setAlertas] = useState<AlertasEstoque | null>(null)
  const [erro, setErro] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    Promise.all([obterRelatorio(controlador.signal), obterAlertas(controlador.signal)])
      .then(([r, a]) => {
        setErro('')
        setRelatorio(r)
        setAlertas(a)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar o painel.')
      })
    return () => controlador.abort()
  }, [recarregar])

  const carregando = relatorio === null && !erro
  const ind = relatorio?.indicadores
  const num = (n: number | undefined) => (n !== undefined ? inteiro(n) : '—')
  const atencao = alertas?.produtos.slice(0, LIMITE_ATENCAO) ?? []

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Dashboard</h1>
          <p className="page-header__subtitle">Visão geral do catálogo e do estoque.</p>
        </div>
      </header>

      {erro ? (
        <section className="panel">
          <div className="empty empty--error" role="alert">
            <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
            <h3 className="empty__title">Não foi possível carregar o painel</h3>
            <p className="empty__text">{erro}</p>
            <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
              <IconeRecarregar tamanho={15} />
              Tentar novamente
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="kpis kpis--dashboard" aria-label="Indicadores" aria-busy={carregando}>
            <CartaoKpi titulo="Total de produtos" valor={num(ind?.total_produtos)} descricao={ind ? `${ind.produtos_ativos} ativos · ${ind.produtos_inativos} inativos` : ''} icone={<IconeCaixa />} carregando={carregando} />
            <CartaoKpi titulo="Valor em estoque" valor={ind ? formatarPreco(ind.valor_total_estoque) : '—'} descricao={ind ? `${inteiro(ind.total_unidades)} unidades` : ''} icone={<span aria-hidden="true">$</span>} carregando={carregando} />
            <CartaoKpi titulo="Estoque baixo" valor={num(ind?.estoque_baixo)} descricao="No limite ou abaixo do mínimo" icone={<IconeTriangulo />} tom="alerta" carregando={carregando} />
            <CartaoKpi titulo="Esgotados" valor={num(ind?.esgotados)} descricao="Sem unidades disponíveis" icone={<IconeBloqueado />} tom="perigo" carregando={carregando} />
          </section>

          <div className="relatorio-grid">
            <section className="panel" aria-labelledby="dash-situacao">
              <div className="panel__header">
                <h2 className="panel__title" id="dash-situacao">Situação do estoque</h2>
                <a className="btn btn--outline btn--sm" href={link('relatorios')}>Ver relatórios</a>
              </div>
              <div className="painel-corpo">
                {!relatorio ? <span className="skeleton" style={{ width: '100%', height: 90 }} /> : <RoscaSituacao dados={relatorio.por_situacao} />}
              </div>
            </section>

            <section className="panel" aria-labelledby="dash-atencao">
              <div className="panel__header">
                <h2 className="panel__title" id="dash-atencao">Precisam de atenção</h2>
                <a className="btn btn--outline btn--sm" href={link('alertas')}>Ver alertas</a>
              </div>
              {!alertas ? (
                <div className="painel-corpo"><span className="skeleton" style={{ width: '100%', height: 90 }} /></div>
              ) : atencao.length === 0 ? (
                <div className="empty">
                  <span className="empty__icon empty__icon--ok"><IconeCheck tamanho={22} /></span>
                  <h3 className="empty__title">Estoque em dia</h3>
                  <p className="empty__text">Nenhum produto com estoque baixo ou esgotado.</p>
                </div>
              ) : (
                <ul className="ranking">
                  {atencao.map((p) => (
                    <li key={p.id} className="ranking__item">
                      <div className="ranking__nome">
                        <a className="link-produto" href={linkProduto(p.id)}>{p.nome}</a>
                        <span className="cell-sub">{p.categoria.nome}</span>
                      </div>
                      <div className="ranking__qtd">
                        <strong>{p.quantidade}</strong>
                        <span className="cell-sub">mín. {p.estoque_minimo}</span>
                      </div>
                      <SituacaoEstoque situacao={p.situacao_estoque} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  )
}
