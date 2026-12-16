import type { ReactNode } from 'react'

interface Props {
  titulo: string
  valor: string
  descricao: string
  icone: ReactNode
  /** Mostra o esqueleto de carregamento no lugar do valor. */
  carregando?: boolean
  /** Cor de destaque do ícone. */
  tom?: 'padrao' | 'alerta' | 'perigo' | 'sucesso'
}

/** Cartão de indicador reutilizado em Produtos, Alertas e Relatórios. */
export function CartaoKpi({ titulo, valor, descricao, icone, carregando = false, tom = 'padrao' }: Props) {
  return (
    <article className="kpi">
      <div className="kpi__head">
        <h2 className="kpi__title">{titulo}</h2>
        <span className={`kpi__icon kpi__icon--${tom}`}>{icone}</span>
      </div>
      {carregando ? (
        <>
          <span className="skeleton skeleton--value" />
          <span className="skeleton skeleton--text" />
        </>
      ) : (
        <>
          <p className="kpi__value">{valor}</p>
          <p className="kpi__hint">{descricao}</p>
        </>
      )}
    </article>
  )
}
