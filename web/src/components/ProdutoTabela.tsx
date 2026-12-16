import type { Produto } from '../types'
import { formatarData, formatarPreco } from '../utils/formatar'
import { linkProduto } from '../utils/rotas'
import { IconeEditar, IconeLixeira, IconeOlho } from './Icones'
import { SituacaoEstoque } from './SituacaoEstoque'

interface Props {
  produtos: Produto[]
  onEditar: (produto: Produto) => void
  onExcluir: (produto: Produto) => void
}

export function ProdutoTabela({ produtos, onEditar, onExcluir }: Props) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th scope="col" className="col-id">ID</th>
            <th scope="col">Produto</th>
            <th scope="col" className="num">Preço</th>
            <th scope="col">Status</th>
            <th scope="col">Estoque</th>
            <th scope="col">Cadastrado em</th>
            <th scope="col" className="col-actions">Ações</th>
          </tr>
        </thead>
        <tbody>
          {produtos.map((p) => (
            <tr key={p.id}>
              <td className="col-id" data-label="ID">#{p.id}</td>
              <td className="col-name" data-label="Produto">
                <a className="link-produto" href={linkProduto(p.id)}>{p.nome}</a>
                <span className="cell-sub">{p.categoria.nome}</span>
              </td>
              <td className="num col-price" data-label="Preço">{formatarPreco(p.preco)}</td>
              <td className="col-status" data-label="Status">
                <span className={`badge ${p.ativo ? 'badge--on' : 'badge--off'}`}>
                  <span className="badge__dot" aria-hidden="true" />
                  {p.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </td>
              <td className="col-stock" data-label="Estoque">
                <div className="stock">
                  <span className="stock__qty">
                    {p.quantidade} <span className="stock__min">(mín. {p.estoque_minimo})</span>
                  </span>
                  <SituacaoEstoque situacao={p.situacao_estoque} />
                </div>
              </td>
              <td className="col-date" data-label="Cadastrado em">{formatarData(p.data_cadastro)}</td>
              <td className="col-actions">
                <div className="actions">
                  <a className="btn btn--outline btn--sm" href={linkProduto(p.id)} aria-label={`Visualizar ${p.nome}`}>
                    <IconeOlho tamanho={14} />
                    Visualizar
                  </a>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => onEditar(p)}
                    aria-label={`Editar ${p.nome}`}
                  >
                    <IconeEditar tamanho={14} />
                    Editar
                  </button>
                  <button
                    type="button"
                    className="btn btn--outline btn--sm btn--perigo"
                    onClick={() => onExcluir(p)}
                    aria-label={`Excluir ${p.nome}`}
                  >
                    <IconeLixeira tamanho={14} />
                    Excluir
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Linhas de carregamento com o mesmo formato da tabela. */
export function TabelaCarregando() {
  return (
    <div className="table-wrap" role="status" aria-label="Carregando produtos">
      <table className="table table--loading" aria-hidden="true">
        <tbody>
          {Array.from({ length: 5 }, (_, i) => (
            <tr key={i}>
              <td className="col-id"><span className="skeleton" style={{ width: 28 }} /></td>
              <td className="col-name"><span className="skeleton" style={{ width: `${55 - i * 6}%` }} /></td>
              <td className="num col-price"><span className="skeleton" style={{ width: 72 }} /></td>
              <td className="col-status"><span className="skeleton" style={{ width: 56 }} /></td>
              <td className="col-stock"><span className="skeleton" style={{ width: 84 }} /></td>
              <td className="col-date"><span className="skeleton" style={{ width: 110 }} /></td>
              <td className="col-actions"><span className="skeleton" style={{ width: 64 }} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
