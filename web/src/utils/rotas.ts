import { useEffect, useState } from 'react'

/** Páginas da aplicação. Cada uma corresponde a um hash da URL (ex.: #/alertas). */
export type Pagina = 'produtos' | 'alertas'

const PAGINAS: Pagina[] = ['produtos', 'alertas']
const PADRAO: Pagina = 'produtos'

function lerHash(): Pagina {
  const nome = window.location.hash.replace(/^#\/?/, '').split('/')[0]
  return (PAGINAS as string[]).includes(nome) ? (nome as Pagina) : PADRAO
}

/** Roteador mínimo baseado em `location.hash` (sem biblioteca externa). */
export function useRota(): Pagina {
  const [pagina, setPagina] = useState<Pagina>(lerHash)
  useEffect(() => {
    const aoMudar = () => setPagina(lerHash())
    window.addEventListener('hashchange', aoMudar)
    return () => window.removeEventListener('hashchange', aoMudar)
  }, [])
  return pagina
}

export const link = (pagina: Pagina): string => `#/${pagina}`
