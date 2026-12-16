import type { ResumoEstoque } from '../types'
/** Rosca em SVG: cada fatia é um traço de círculo (circunferência normalizada em 100). */
export function RoscaSituacao({ dados }: { dados: ResumoEstoque }) {
  const fatias = [
    { chave: 'normal', rotulo: 'Normal', valor: dados.normal },
    { chave: 'baixo', rotulo: 'Estoque baixo', valor: dados.baixo },
    { chave: 'esgotado', rotulo: 'Esgotado', valor: dados.esgotado },
  ]
  let acumulado = 0
  const descricao = fatias.map((f) => `${f.rotulo}: ${f.valor}`).join(', ')
  return (
    <div className="rosca">
      <svg viewBox="0 0 42 42" className="rosca__svg" role="img" aria-label={`Produtos por situação. ${descricao}`}>
        <circle className="rosca__trilho" cx="21" cy="21" r="15.9155" />
        {dados.total > 0 &&
          fatias.map((f) => {
            if (f.valor === 0) return null
            const parte = (f.valor / dados.total) * 100
            const inicio = acumulado
            acumulado += parte
            return (
              <circle
                key={f.chave}
                className={`rosca__fatia rosca__fatia--${f.chave}`}
                cx="21"
                cy="21"
                r="15.9155"
                strokeDasharray={`${parte} ${100 - parte}`}
                strokeDashoffset={25 - inicio}
              />
            )
          })}
        <text x="21" y="21" className="rosca__total" textAnchor="middle" dominantBaseline="central">
          {dados.total}
        </text>
      </svg>
      <ul className="legenda">
        {fatias.map((f) => (
          <li key={f.chave}>
            <span className={`legenda__marca legenda__marca--${f.chave}`} aria-hidden="true" />
            <span className="legenda__rotulo">{f.rotulo}</span>
            <strong>{f.valor}</strong>
            <span className="legenda__pct">
              {dados.total > 0 ? `${Math.round((f.valor / dados.total) * 100)}%` : '0%'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export interface LinhaBarra {
  chave: string | number
  rotulo: string
  href?: string
  valor: number
  texto: string
  sub?: string
}

/** Barras horizontais em CSS; a largura é proporcional ao maior valor da lista. */
export function Barras({ linhas, descricao }: { linhas: LinhaBarra[]; descricao: string }) {
  const maximo = Math.max(...linhas.map((l) => l.valor), 0)
  return (
    <ul className="barras" aria-label={descricao}>
      {linhas.map((l) => (
        <li key={l.chave} className="barras__item">
          <div className="barras__topo">
            {l.href ? (
              <a className="link-produto barras__rotulo" href={l.href}>{l.rotulo}</a>
            ) : (
              <span className="barras__rotulo">{l.rotulo}</span>
            )}
            <span className="barras__texto">{l.texto}</span>
          </div>
          <div className="barras__trilho" aria-hidden="true">
            <div className="barras__barra" style={{ width: maximo > 0 ? `${(l.valor / maximo) * 100}%` : '0%' }} />
          </div>
          {l.sub && <span className="barras__sub">{l.sub}</span>}
        </li>
      ))}
    </ul>
  )
}
