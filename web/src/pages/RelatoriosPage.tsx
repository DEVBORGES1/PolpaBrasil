import { useEffect, useState } from 'react'
import { CartaoKpi } from '../components/CartaoKpi'
import {
  IconeAlerta,
  IconeBloqueado,
  IconeCaixa,
  IconeCheck,
  IconeRecarregar,
  IconeTriangulo,
} from '../components/Icones'
import { Barras, RoscaSituacao } from '../components/Graficos'
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { obterRelatorio } from '../services/relatoriosApi'
import { ApiError } from '../services/produtosApi'
import type { RelatorioResumo } from '../types'
import { formatarPreco, inteiro } from '../utils/formatar'
import { link, linkProduto } from '../utils/rotas'

function Vazio({ texto }: { texto: string }) {
  return <p className="painel-vazio">{texto}</p>
}

export function RelatoriosPage() {
  const [dados, setDados] = useState<RelatorioResumo | null>(null)
  const [erro, setErro] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setErro('')
    obterRelatorio(controlador.signal)
      .then(setDados)
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os relatórios.')
      })
    return () => controlador.abort()
  }, [recarregar])

  const carregando = dados === null && !erro
  const ind = dados?.indicadores
  const num = (n: number | undefined) => (n !== undefined ? inteiro(n) : '—')

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Relatórios</h1>
          <p className="page-header__subtitle">Indicadores e análises calculados a partir do estoque atual.</p>
        </div>
      </header>

      {erro ? (
        <section className="panel">
          <div className="empty empty--error" role="alert">
            <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
            <h3 className="empty__title">Não foi possível carregar os relatórios</h3>
            <p className="empty__text">{erro}</p>
            <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
              <IconeRecarregar tamanho={15} />
              Tentar novamente
            </button>
          </div>
        </section>
      ) : (
        <>
          <section className="kpis kpis--relatorio" aria-label="Indicadores gerais" aria-busy={carregando}>
            <CartaoKpi titulo="Total de produtos" valor={num(ind?.total_produtos)} descricao="Cadastrados no catálogo" icone={<IconeCaixa />} carregando={carregando} />
            <CartaoKpi titulo="Total de unidades" valor={num(ind?.total_unidades)} descricao="Soma das quantidades em estoque" icone={<IconeCaixa />} carregando={carregando} />
            <CartaoKpi titulo="Valor total em estoque" valor={ind ? formatarPreco(ind.valor_total_estoque) : '—'} descricao="Soma de preço × quantidade" icone={<span aria-hidden="true">$</span>} carregando={carregando} />
            <CartaoKpi titulo="Produtos ativos" valor={num(ind?.produtos_ativos)} descricao="Disponíveis no catálogo" icone={<IconeCheck />} tom="sucesso" carregando={carregando} />
            <CartaoKpi titulo="Produtos inativos" valor={num(ind?.produtos_inativos)} descricao="Fora do catálogo" icone={<IconeBloqueado />} carregando={carregando} />
            <CartaoKpi titulo="Estoque baixo" valor={num(ind?.estoque_baixo)} descricao="No limite ou abaixo do mínimo" icone={<IconeTriangulo />} tom="alerta" carregando={carregando} />
            <CartaoKpi titulo="Esgotados" valor={num(ind?.esgotados)} descricao="Sem unidades disponíveis" icone={<IconeBloqueado />} tom="perigo" carregando={carregando} />
          </section>

          <div className="relatorio-grid">
            <section className="panel" aria-labelledby="rel-categoria">
              <div className="panel__header"><h2 className="panel__title" id="rel-categoria">Distribuição por categoria</h2></div>
              <div className="painel-corpo">
                {!dados ? (
                  <span className="skeleton" style={{ width: '100%', height: 90 }} />
                ) : dados.por_categoria.every((c) => c.quantidade_produtos === 0) ? (
                  <Vazio texto="Nenhum produto cadastrado ainda." />
                ) : (
                  <Barras
                    descricao="Produtos por categoria"
                    linhas={dados.por_categoria
                      .filter((c) => c.quantidade_produtos > 0)
                      .map((c) => ({
                        chave: c.categoria_id,
                        rotulo: c.categoria,
                        href: link('produtos', { categoria: c.categoria_id }),
                        valor: c.quantidade_produtos,
                        texto: `${c.quantidade_produtos} ${c.quantidade_produtos === 1 ? 'produto' : 'produtos'}`,
                        sub: `${inteiro(c.total_unidades)} un. · ${formatarPreco(c.valor_estoque)} em estoque`,
                      }))}
                  />
                )}
              </div>
            </section>

            <section className="panel" aria-labelledby="rel-situacao">
              <div className="panel__header"><h2 className="panel__title" id="rel-situacao">Produtos por situação</h2></div>
              <div className="painel-corpo">
                {!dados ? (
                  <span className="skeleton" style={{ width: '100%', height: 90 }} />
                ) : (
                  <RoscaSituacao dados={dados.por_situacao} />
                )}
              </div>
            </section>

            <section className="panel" aria-labelledby="rel-maiores">
              <div className="panel__header"><h2 className="panel__title" id="rel-maiores">Maiores valores em estoque</h2></div>
              <div className="painel-corpo">
                {!dados ? (
                  <span className="skeleton" style={{ width: '100%', height: 90 }} />
                ) : dados.maiores_valores_em_estoque.length === 0 ? (
                  <Vazio texto="Nenhum produto com unidades em estoque." />
                ) : (
                  <Barras
                    descricao="Produtos com maior valor em estoque"
                    linhas={dados.maiores_valores_em_estoque.map((p) => ({
                      chave: p.id,
                      rotulo: p.nome,
                      href: linkProduto(p.id),
                      valor: p.valor_total_estoque,
                      texto: formatarPreco(p.valor_total_estoque),
                      sub: `${inteiro(p.quantidade)} un. × ${formatarPreco(p.preco)}`,
                    }))}
                  />
                )}
              </div>
            </section>

            <section className="panel" aria-labelledby="rel-menores">
              <div className="panel__header"><h2 className="panel__title" id="rel-menores">Menores quantidades</h2></div>
              {!dados ? (
                <div className="painel-corpo"><span className="skeleton" style={{ width: '100%', height: 90 }} /></div>
              ) : dados.menores_quantidades.length === 0 ? (
                <div className="painel-corpo"><Vazio texto="Nenhum produto cadastrado ainda." /></div>
              ) : (
                <ul className="ranking">
                  {dados.menores_quantidades.map((p) => (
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
