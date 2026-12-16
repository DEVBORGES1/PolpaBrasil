export type SituacaoEstoque = 'normal' | 'baixo' | 'esgotado'

export interface CategoriaResumo {
  id: number
  nome: string
}

export interface Categoria extends CategoriaResumo {
  descricao: string | null
  data_criacao: string
  quantidade_produtos: number
}

export interface CategoriaEntrada {
  nome: string
  descricao: string | null
}

export interface Produto {
  id: number
  nome: string
  preco: number
  ativo: boolean
  data_cadastro: string
  quantidade: number
  estoque_minimo: number
  categoria: CategoriaResumo
  situacao_estoque: SituacaoEstoque
  valor_total_estoque: number
}

export interface ResumoEstoque {
  normal: number
  baixo: number
  esgotado: number
  atencao: number
  total: number
}

export interface IndicadoresGerais {
  total_produtos: number
  total_unidades: number
  valor_total_estoque: number
  produtos_ativos: number
  produtos_inativos: number
  estoque_baixo: number
  esgotados: number
}

export interface ProdutosPorCategoria {
  categoria_id: number
  categoria: string
  quantidade_produtos: number
  total_unidades: number
  valor_estoque: number
}

export interface RelatorioResumo {
  indicadores: IndicadoresGerais
  por_categoria: ProdutosPorCategoria[]
  por_situacao: ResumoEstoque
  maiores_valores_em_estoque: Produto[]
  menores_quantidades: Produto[]
}

export interface AlertasEstoque {
  resumo: ResumoEstoque
  produtos: Produto[]
}

// Dados enviados ao criar ou editar (id, data_cadastro e campos calculados vêm do servidor).
export interface ProdutoEntrada {
  nome: string
  preco: number
  ativo: boolean
  quantidade: number
  estoque_minimo: number
  /** Omitida: o servidor usa "Sem categoria" (cadastro) ou mantém a atual (edição). */
  categoria_id?: number
}
