import type { Produto, ProdutoEntrada, SituacaoEstoque } from '../types'
import { JSON_HEADERS, requisitar } from './http'

export { ApiError } from './http'

export interface FiltrosProdutos {
  q?: string
  categoriaId?: number | null
  situacao?: SituacaoEstoque | null
}

export function listarProdutos(filtros: FiltrosProdutos = {}, signal?: AbortSignal): Promise<Produto[]> {
  const params = new URLSearchParams()
  if (filtros.q?.trim()) params.set('q', filtros.q.trim())
  if (filtros.categoriaId) params.set('categoria_id', String(filtros.categoriaId))
  if (filtros.situacao) params.set('situacao', filtros.situacao)
  const consulta = params.toString()
  return requisitar<Produto[]>(`/produtos${consulta ? `?${consulta}` : ''}`, { signal })
}

export function obterProduto(id: number, signal?: AbortSignal): Promise<Produto> {
  return requisitar<Produto>(`/produtos/${id}`, { signal })
}

export function criarProduto(dados: ProdutoEntrada): Promise<Produto> {
  return requisitar<Produto>('/produtos', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(dados),
  })
}

/** Exclusão definitiva: não há como desfazer. */
export function excluirProduto(id: number): Promise<void> {
  return requisitar<void>(`/produtos/${id}`, { method: 'DELETE' })
}

/** Ajuste direto de quantidade e estoque mínimo (não registra movimentações). */
export function ajustarEstoque(id: number, quantidade: number, estoqueMinimo: number): Promise<Produto> {
  return requisitar<Produto>(`/produtos/${id}/estoque`, {
    method: 'PATCH',
    headers: JSON_HEADERS,
    body: JSON.stringify({ quantidade, estoque_minimo: estoqueMinimo }),
  })
}

export function atualizarProduto(id: number, dados: ProdutoEntrada): Promise<Produto> {
  return requisitar<Produto>(`/produtos/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(dados),
  })
}
