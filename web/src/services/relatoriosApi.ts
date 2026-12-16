import type { RelatorioResumo } from '../types'
import { requisitar } from './http'

export function obterRelatorio(signal?: AbortSignal): Promise<RelatorioResumo> {
  return requisitar<RelatorioResumo>('/relatorios/resumo', { signal })
}
