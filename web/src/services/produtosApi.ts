import { API_URL } from '../config'
import type { Produto, ProdutoEntrada } from '../types'

/** Erro com mensagem já pronta para mostrar ao usuário. */
export class ApiError extends Error {}

async function requisitar<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response
  try {
    resposta = await fetch(`${API_URL}${caminho}`, init)
  } catch (erro) {
    if (erro instanceof DOMException && erro.name === 'AbortError') throw erro
    throw new ApiError(`Não foi possível conectar à API (${API_URL}). Verifique se ela está em execução.`)
  }

  if (!resposta.ok) {
    let mensagem = `A API retornou um erro (HTTP ${resposta.status}).`
    try {
      const corpo = await resposta.json()
      if (typeof corpo.detail === 'string') mensagem = corpo.detail
    } catch {
      // corpo sem JSON: mantém a mensagem padrão
    }
    throw new ApiError(mensagem)
  }
  return resposta.json() as Promise<T>
}

const JSON_HEADERS = { 'Content-Type': 'application/json' }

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
