import type { Produto } from '../types'
import { formatarPreco } from '../utils/formatar'
import { CartaoKpi } from './CartaoKpi'
import { IconeCaixa, IconeCheck, IconeMoeda } from './Icones'

interface Props {
  /** Todos os produtos cadastrados (sem filtro de busca); null enquanto carrega. */
  produtos: Produto[] | null
  /** Falha ao carregar os dados dos indicadores. */
  erro: boolean
}

export function Indicadores({ produtos, erro }: Props) {
  const carregando = produtos === null && !erro
  const lista = produtos ?? []
  const total = lista.length
  const ativos = lista.filter((p) => p.ativo).length
  const valorTotal = lista.reduce((soma, p) => soma + Number(p.preco), 0)
  const percentual = total > 0 ? Math.round((ativos / total) * 100) : 0
  const indisponivel = erro && produtos === null
  const dica = (texto: string) => (indisponivel ? 'Não foi possível calcular' : texto)

  return (
    <section className="kpis" aria-label="Indicadores" aria-busy={carregando}>
      <CartaoKpi
        titulo="Total de produtos"
        valor={indisponivel ? '—' : String(total)}
        descricao={dica(total === 1 ? 'Produto cadastrado no catálogo' : 'Produtos cadastrados no catálogo')}
        icone={<IconeCaixa />}
        carregando={carregando}
      />
      <CartaoKpi
        titulo="Produtos ativos"
        valor={indisponivel ? '—' : String(ativos)}
        descricao={dica(total > 0 ? `${percentual}% do catálogo disponível` : 'Aguardando o primeiro cadastro')}
        icone={<IconeCheck />}
        carregando={carregando}
      />
      <CartaoKpi
        titulo="Valor total"
        valor={indisponivel ? '—' : formatarPreco(valorTotal)}
        descricao={dica('Soma dos preços cadastrados')}
        icone={<IconeMoeda />}
        carregando={carregando}
      />
    </section>
  )
}
