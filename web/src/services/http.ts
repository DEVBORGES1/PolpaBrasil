import { API_URL } from '../config'

/** Erro com mensagem já pronta para mostrar ao usuário. */
export class ApiError extends Error {}

export const JSON_HEADERS = { 'Content-Type': 'application/json' }

export async function requisitar<T>(caminho: string, init?: RequestInit): Promise<T> {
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
  if (resposta.status === 204) return undefined as T // sem corpo (ex.: DELETE)
  return resposta.json() as Promise<T>
}
