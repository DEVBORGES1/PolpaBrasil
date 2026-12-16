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
