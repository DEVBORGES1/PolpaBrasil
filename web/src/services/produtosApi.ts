import type { Produto, ProdutoEntrada } from '../types'
import { JSON_HEADERS, requisitar } from './http'

export { ApiError } from './http'

export function listarProdutos(q: string, signal?: AbortSignal): Promise<Produto[]> {
  const params = q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''
  return requisitar<Produto[]>(`/produtos${params}`, { signal })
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
