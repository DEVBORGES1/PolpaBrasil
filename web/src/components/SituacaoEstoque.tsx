import type { SituacaoEstoque as Situacao } from '../types'

const ROTULOS: Record<Situacao, { texto: string; classe: string }> = {
  normal: { texto: 'Normal', classe: 'badge--on' },
  baixo: { texto: 'Estoque baixo', classe: 'badge--warn' },
  esgotado: { texto: 'Esgotado', classe: 'badge--danger' },
}

/** Selo com a situação do estoque (normal, baixo ou esgotado). */
export function SituacaoEstoque({ situacao }: { situacao: Situacao }) {
  const { texto, classe } = ROTULOS[situacao]
  return (
    <span className={`badge ${classe}`}>
      <span className="badge__dot" aria-hidden="true" />
      {texto}
    </span>
  )
}
