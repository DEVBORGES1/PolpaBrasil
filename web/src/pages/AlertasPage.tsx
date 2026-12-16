import { useCallback, useEffect, useState } from 'react'
import { CartaoKpi } from '../components/CartaoKpi'
import {
  IconeAlerta,
  IconeBloqueado,
  IconeCheck,
  IconeEditar,
  IconeOlho,
  IconeRecarregar,
  IconeTriangulo,
} from '../components/Icones'
import { ProdutoForm } from '../components/ProdutoForm'
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { Toast } from '../components/Toast'
import { obterAlertas } from '../services/estoqueApi'
import { ApiError, atualizarProduto } from '../services/produtosApi'
import type { AlertasEstoque, Produto, ProdutoEntrada } from '../types'
import { linkProduto } from '../utils/rotas'

type Filtro = 'todos' | 'baixo' | 'esgotado'

interface Props {
  onAlterado: () => void
}

export function AlertasPage({ onAlterado }: Props) {
  const [dados, setDados] = useState<AlertasEstoque | null>(null)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [editando, setEditando] = useState<Produto | undefined>(undefined)
  const [sucesso, setSucesso] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setErro('')
    obterAlertas(controlador.signal)
      .then(setDados)
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar os alertas.')
      })
    return () => controlador.abort()
  }, [recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fechar = useCallback(() => setEditando(undefined), [])

  async function salvar(entrada: ProdutoEntrada) {
    if (!editando) return
    await atualizarProduto(editando.id, entrada)
    setSucesso(`“${entrada.nome}” foi atualizado com sucesso.`)
    setEditando(undefined)
    setRecarregar((n) => n + 1)
    onAlterado()
  }

  const carregando = dados === null && !erro
  const resumo = dados?.resumo
  const lista = (dados?.produtos ?? []).filter((p) => filtro === 'todos' || p.situacao_estoque === filtro)
  const num = (n: number | undefined) => (resumo && n !== undefined ? String(n) : '—')

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Alertas de estoque</h1>
          <p className="page-header__subtitle">Produtos que precisam de reposição ou atenção.</p>
        </div>
      </header>

      <section className="kpis" aria-label="Resumo do estoque" aria-busy={carregando}>
        <CartaoKpi
          titulo="Estoque baixo"
          valor={num(resumo?.baixo)}
          descricao="Quantidade igual ou abaixo do mínimo"
          icone={<IconeTriangulo />}
          tom="alerta"
          carregando={carregando}
        />
        <CartaoKpi
          titulo="Esgotados"
          valor={num(resumo?.esgotado)}
          descricao="Sem nenhuma unidade disponível"
          icone={<IconeBloqueado />}
          tom="perigo"
          carregando={carregando}
        />
        <CartaoKpi
          titulo="Estoque normal"
          valor={num(resumo?.normal)}
          descricao="Acima do estoque mínimo"
          icone={<IconeCheck />}
          tom="sucesso"
          carregando={carregando}
        />
      </section>

      <section className="panel" aria-labelledby="atencao-titulo">
        <div className="panel__header">
          <div className="panel__heading">
            <h2 className="panel__title" id="atencao-titulo">Precisam de atenção</h2>
            {resumo && <span className="panel__count">{resumo.atencao} {resumo.atencao === 1 ? 'produto' : 'produtos'}</span>}
          </div>
          <div className="segmented" role="group" aria-label="Filtrar por situação">
            {(
              [
                ['todos', 'Todos'],
                ['baixo', 'Estoque baixo'],
                ['esgotado', 'Esgotados'],
              ] as [Filtro, string][]
            ).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                className={`segmented__item${filtro === valor ? ' is-active' : ''}`}
                aria-pressed={filtro === valor}
                onClick={() => setFiltro(valor)}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        <div aria-busy={carregando}>
          {carregando ? (
            <div className="table-wrap" role="status" aria-label="Carregando alertas">
              <table className="table table--loading table--alertas" aria-hidden="true">
                <tbody>
                  {Array.from({ length: 4 }, (_, i) => (
                    <tr key={i}>
                      <td className="col-name"><span className="skeleton" style={{ width: `${55 - i * 6}%` }} /></td>
                      <td className="col-qty"><span className="skeleton" style={{ width: 40 }} /></td>
                      <td className="col-min"><span className="skeleton" style={{ width: 40 }} /></td>
                      <td className="col-status"><span className="skeleton" style={{ width: 90 }} /></td>
                      <td className="col-actions"><span className="skeleton" style={{ width: 64 }} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : erro ? (
            <div className="empty empty--error" role="alert">
              <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
              <h3 className="empty__title">Não foi possível carregar os alertas</h3>
              <p className="empty__text">{erro}</p>
              <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
                <IconeRecarregar tamanho={15} />
                Tentar novamente
              </button>
            </div>
          ) : lista.length === 0 ? (
            <div className="empty">
              <span className="empty__icon empty__icon--ok"><IconeCheck tamanho={22} /></span>
              <h3 className="empty__title">
                {filtro === 'todos' ? 'Estoque em dia' : 'Nenhum produto nesta situação'}
              </h3>
              <p className="empty__text">
                {filtro === 'todos'
                  ? 'Nenhum produto com estoque baixo ou esgotado no momento.'
                  : 'Escolha outro filtro para ver os demais produtos.'}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table table--alertas">
                <thead>
                  <tr>
                    <th scope="col">Produto</th>
                    <th scope="col" className="num">Quantidade</th>
                    <th scope="col" className="num">Mínimo</th>
                    <th scope="col">Situação</th>
                    <th scope="col" className="col-actions">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((p) => (
                    <tr key={p.id}>
                      <td className="col-name" data-label="Produto">
                        <a className="link-produto" href={linkProduto(p.id)}>{p.nome}</a>
                        <span className="cell-sub">{p.categoria.nome}</span>
                      </td>
                      <td className="num col-qty" data-label="Quantidade">{p.quantidade}</td>
                      <td className="num col-min" data-label="Mínimo">{p.estoque_minimo}</td>
                      <td className="col-status" data-label="Situação"><SituacaoEstoque situacao={p.situacao_estoque} /></td>
                      <td className="col-actions">
                        <div className="actions">
                          <a className="btn btn--outline btn--sm" href={linkProduto(p.id)} aria-label={`Visualizar ${p.nome}`}>
                            <IconeOlho tamanho={14} />
                            Visualizar
                          </a>
                          <button
                            type="button"
                            className="btn btn--outline btn--sm"
                            onClick={() => setEditando(p)}
                            aria-label={`Editar ${p.nome}`}
                          >
                            <IconeEditar tamanho={14} />
                            Editar
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {editando && <ProdutoForm key={editando.id} produto={editando} onSalvar={salvar} onCancelar={fechar} />}
      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </main>
  )
}
