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
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { obterRelatorio } from '../services/relatoriosApi'
import { ApiError } from '../services/produtosApi'
import type { RelatorioResumo, ResumoEstoque } from '../types'
import { formatarPreco } from '../utils/formatar'
import { link, linkProduto } from '../utils/rotas'

const inteiro = (n: number) => n.toLocaleString('pt-BR')

/** Rosca em SVG: cada fatia é um traço de círculo (circunferência normalizada em 100). */
function RoscaSituacao({ dados }: { dados: ResumoEstoque }) {
  const fatias = [
    { chave: 'normal', rotulo: 'Normal', valor: dados.normal },
    { chave: 'baixo', rotulo: 'Estoque baixo', valor: dados.baixo },
    { chave: 'esgotado', rotulo: 'Esgotado', valor: dados.esgotado },
  ]
  let acumulado = 0
  const descricao = fatias.map((f) => `${f.rotulo}: ${f.valor}`).join(', ')
  return (
    <div className="rosca">
      <svg viewBox="0 0 42 42" className="rosca__svg" role="img" aria-label={`Produtos por situação. ${descricao}`}>
        <circle className="rosca__trilho" cx="21" cy="21" r="15.9155" />
        {dados.total > 0 &&
          fatias.map((f) => {
            if (f.valor === 0) return null
            const parte = (f.valor / dados.total) * 100
            const inicio = acumulado
            acumulado += parte
            return (
              <circle
                key={f.chave}
                className={`rosca__fatia rosca__fatia--${f.chave}`}
                cx="21"
                cy="21"
                r="15.9155"
                strokeDasharray={`${parte} ${100 - parte}`}
                strokeDashoffset={25 - inicio}
              />
            )
          })}
        <text x="21" y="21" className="rosca__total" textAnchor="middle" dominantBaseline="central">
          {dados.total}
        </text>
      </svg>
      <ul className="legenda">
        {fatias.map((f) => (
          <li key={f.chave}>
            <span className={`legenda__marca legenda__marca--${f.chave}`} aria-hidden="true" />
            <span className="legenda__rotulo">{f.rotulo}</span>
            <strong>{f.valor}</strong>
            <span className="legenda__pct">
              {dados.total > 0 ? `${Math.round((f.valor / dados.total) * 100)}%` : '0%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

interface LinhaBarra {
  chave: string | number
  rotulo: string
  href?: string
  valor: number
  texto: string
  sub?: string
}

/** Barras horizontais em CSS; a largura é proporcional ao maior valor da lista. */
function Barras({ linhas, descricao }: { linhas: LinhaBarra[]; descricao: string }) {
  const maximo = Math.max(...linhas.map((l) => l.valor), 0)
  return (
    <ul className="barras" aria-label={descricao}>
      {linhas.map((l) => (
        <li key={l.chave} className="barras__item">
          <div className="barras__topo">
            {l.href ? (
              <a className="link-produto barras__rotulo" href={l.href}>{l.rotulo}</a>
            ) : (
              <span className="barras__rotulo">{l.rotulo}</span>
            )}
            <span className="barras__texto">{l.texto}</span>
          </div>
          <div className="barras__trilho" aria-hidden="true">
            <div className="barras__barra" style={{ width: maximo > 0 ? `${(l.valor / maximo) * 100}%` : '0%' }} />
          </div>
          {l.sub && <span className="barras__sub">{l.sub}</span>}
        </li>
      ))}
    </ul>
  )
}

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
