import type { ReactNode } from 'react'
import type { Produto } from '../types'
import { formatarPreco } from '../utils/formatar'
import { IconeCaixa, IconeCheck, IconeMoeda } from './Icones'

interface Props {
  /** Todos os produtos cadastrados (sem filtro de busca); null enquanto carrega. */
  produtos: Produto[] | null
  /** Falha ao carregar os dados dos indicadores. */
  erro: boolean
}

interface Cartao {
  titulo: string
  valor: string
  descricao: string
  icone: ReactNode
}

export function Indicadores({ produtos, erro }: Props) {
  const carregando = produtos === null && !erro
  const lista = produtos ?? []
  const total = lista.length
  const ativos = lista.filter((p) => p.ativo).length
  const valorTotal = lista.reduce((soma, p) => soma + Number(p.preco), 0)
  const percentual = total > 0 ? Math.round((ativos / total) * 100) : 0
  const indisponivel = erro && produtos === null

  const cartoes: Cartao[] = [
    {
      titulo: 'Total de produtos',
      valor: indisponivel ? '—' : String(total),
      descricao: total === 1 ? 'Produto cadastrado no catálogo' : 'Produtos cadastrados no catálogo',
      icone: <IconeCaixa />,
    },
    {
      titulo: 'Produtos ativos',
      valor: indisponivel ? '—' : String(ativos),
      descricao: total > 0 ? `${percentual}% do catálogo disponível` : 'Aguardando o primeiro cadastro',
      icone: <IconeCheck />,
    },
    {
      titulo: 'Valor total',
      valor: indisponivel ? '—' : formatarPreco(valorTotal),
      descricao: 'Soma dos preços cadastrados',
      icone: <IconeMoeda />,
    },
  ]

  return (
    <section className="kpis" aria-label="Indicadores" aria-busy={carregando}>
      {cartoes.map((c) => (
        <article className="kpi" key={c.titulo}>
          <div className="kpi__head">
            <h2 className="kpi__title">{c.titulo}</h2>
            <span className="kpi__icon">{c.icone}</span>
          </div>
          {carregando ? (
            <>
              <span className="skeleton skeleton--value" />
              <span className="skeleton skeleton--text" />
            </>
          ) : (
            <>
              <p className="kpi__value">{c.valor}</p>
              <p className="kpi__hint">{indisponivel ? 'Não foi possível calcular' : c.descricao}</p>
            </>
          )}
        </article>
      ))}
    </section>
  )
}
