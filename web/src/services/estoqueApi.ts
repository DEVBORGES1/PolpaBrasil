import type { AlertasEstoque, ResumoEstoque } from '../types'
import { requisitar } from './http'

export function obterResumoEstoque(signal?: AbortSignal): Promise<ResumoEstoque> {
  return requisitar<ResumoEstoque>('/estoque/resumo', { signal })
}

export function obterAlertas(signal?: AbortSignal): Promise<AlertasEstoque> {
  return requisitar<AlertasEstoque>('/estoque/alertas', { signal })
}
