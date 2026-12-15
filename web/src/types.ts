export interface Produto {
  id: number
  nome: string
  preco: number
  ativo: boolean
  data_cadastro: string
}

// Dados enviados ao criar ou editar (id e data_cadastro são gerados pelo servidor).
export interface ProdutoEntrada {
  nome: string
  preco: number
  ativo: boolean
}
