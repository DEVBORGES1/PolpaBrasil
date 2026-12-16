import type { Produto } from '../types'
import { formatarData, formatarPreco } from '../utils/formatar'

interface Props {
  produtos: Produto[]
  onEditar: (produto: Produto) => void
}

export function ProdutoTabela({ produtos, onEditar }: Props) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nome</th>
            <th className="num">Preço</th>
            <th>Status</th>
            <th>Cadastro</th>
            <th aria-label="Ações" />
          </tr>
        </thead>
        <tbody>
          {produtos.map((p) => (
            <tr key={p.id}>
              <td data-label="ID">{p.id}</td>
              <td data-label="Nome" className="strong">{p.nome}</td>
              <td data-label="Preço" className="num">{formatarPreco(p.preco)}</td>
              <td data-label="Status">
                <span className={`badge ${p.ativo ? 'badge--on' : 'badge--off'}`}>
                  {p.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </td>
              <td data-label="Cadastro">{formatarData(p.data_cadastro)}</td>
              <td className="actions">
                <button type="button" className="btn btn--ghost" onClick={() => onEditar(p)}>
                  Editar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
