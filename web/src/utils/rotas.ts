import { useEffect, useState } from 'react'

/** Páginas da aplicação. Cada uma corresponde a um hash da URL (ex.: #/alertas). */
export type Pagina = 'dashboard' | 'produtos' | 'categorias' | 'estoque' | 'alertas' | 'relatorios'

const PAGINAS: Pagina[] = ['dashboard', 'produtos', 'categorias', 'estoque', 'alertas', 'relatorios']
const PADRAO: Pagina = 'dashboard'

export interface Rota {
  pagina: Pagina
  /** Parâmetros depois do "?" no hash (ex.: #/produtos?categoria=3). */
  params: URLSearchParams
  /** Id na rota de detalhe (#/produtos/12); null nas demais. */
  produtoId: number | null
  /** Hash completo; muda a cada navegação (usado para atualizar o contador da sidebar). */
  hash: string
}

function lerHash(): string {
  return window.location.hash
}

function interpretar(hash: string): Rota {
  const [caminho, consulta = ''] = hash.replace(/^#\/?/, '').split('?')
  const [nome, id] = caminho.split('/')
  const pagina = (PAGINAS as string[]).includes(nome) ? (nome as Pagina) : PADRAO
  const produtoId = pagina === 'produtos' && id && /^\d+$/.test(id) ? Number(id) : null
  return { pagina, params: new URLSearchParams(consulta), produtoId, hash }
}

/** Link para os detalhes de um produto. */
export const linkProduto = (id: number): string => `#/produtos/${id}`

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
