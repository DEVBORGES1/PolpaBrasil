import { useEffect, useState } from 'react'

/** Páginas da aplicação. Cada uma corresponde a um hash da URL (ex.: #/alertas). */
export type Pagina = 'produtos' | 'categorias' | 'alertas'

const PAGINAS: Pagina[] = ['produtos', 'categorias', 'alertas']
const PADRAO: Pagina = 'produtos'

export interface Rota {
  pagina: Pagina
  /** Parâmetros depois do "?" no hash (ex.: #/produtos?categoria=3). */
  params: URLSearchParams
}

function lerHash(): string {
  return window.location.hash
}

function interpretar(hash: string): Rota {
  const [caminho, consulta = ''] = hash.replace(/^#\/?/, '').split('?')
  const nome = caminho.split('/')[0]
  const pagina = (PAGINAS as string[]).includes(nome) ? (nome as Pagina) : PADRAO
  return { pagina, params: new URLSearchParams(consulta) }
}

/** Roteador mínimo baseado em `location.hash` (sem biblioteca externa). */
export function useRota(): Rota {
  const [hash, setHash] = useState(lerHash)
  useEffect(() => {
    const aoMudar = () => setHash(lerHash())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])
  return interpretar(hash)
}

export function link(pagina: Pagina, params?: Record<string, string | number>): string {
  const consulta = params ? new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString() : ''
  return `#/${pagina}${consulta ? `?${consulta}` : ''}`
}
