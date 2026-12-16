import type { Categoria, CategoriaEntrada } from '../types'
import { JSON_HEADERS, requisitar } from './http'

export function listarCategorias(signal?: AbortSignal): Promise<Categoria[]> {
  return requisitar<Categoria[]>('/categorias', { signal })
}

export function criarCategoria(dados: CategoriaEntrada): Promise<Categoria> {
  return requisitar<Categoria>('/categorias', {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify(dados),
  })
}

export function atualizarCategoria(id: number, dados: CategoriaEntrada): Promise<Categoria> {
  return requisitar<Categoria>(`/categorias/${id}`, {
    method: 'PUT',
    headers: JSON_HEADERS,
    body: JSON.stringify(dados),
  })
}
