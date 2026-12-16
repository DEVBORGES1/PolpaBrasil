import type { Produto, ProdutoEntrada } from '../types'
import { JSON_HEADERS, requisitar } from './http'

export { ApiError } from './http'

export interface FiltrosProdutos {
  q?: string
  categoriaId?: number | null
}

export function listarProdutos(filtros: FiltrosProdutos = {}, signal?: AbortSignal): Promise<Produto[]> {
  const params = new URLSearchParams()
  if (filtros.q?.trim()) params.set('q', filtros.q.trim())
  if (filtros.categoriaId) params.set('categoria_id', String(filtros.categoriaId))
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

export function atualizarProduto(id: number, dados: ProdutoEntrada): Promise<Produto> {
  return requisitar<Produto>(`/produtos/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(dados),
  })
}
