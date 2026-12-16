import { useEffect, useState } from 'react'
import { IconeAlerta, IconeCheck, IconeRecarregar } from '../components/Icones'
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { Toast } from '../components/Toast'
import { ApiError, ajustarEstoque, listarProdutos } from '../services/produtosApi'
import type { Produto, SituacaoEstoque as Situacao } from '../types'
import { lerInteiro } from '../utils/formatar'
import { linkProduto } from '../utils/rotas'

type Filtro = 'todos' | Situacao

const FILTROS: [Filtro, string][] = [
  ['todos', 'Todos'],
  ['normal', 'Normal'],
  ['baixo', 'Estoque baixo'],
  ['esgotado', 'Esgotados'],
]

interface LinhaProps {
  produto: Produto
  onSalvo: (p: Produto) => void
}

/** Linha com edição rápida: só habilita "Salvar" quando algum valor mudou. */
function LinhaEstoque({ produto, onSalvo }: LinhaProps) {
  const [quantidade, setQuantidade] = useState(String(produto.quantidade))
  const [minimo, setMinimo] = useState(String(produto.estoque_minimo))
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  const qtd = lerInteiro(quantidade)
  const min = lerInteiro(minimo)
  const valido = qtd !== null && min !== null
  const alterado = quantidade !== String(produto.quantidade) || minimo !== String(produto.estoque_minimo)

  async function salvar() {
    if (qtd === null || min === null) return
    setSalvando(true)
    setErro('')
    try {
      const atualizado = await ajustarEstoque(produto.id, qtd, min)
      setQuantidade(String(atualizado.quantidade))
      setMinimo(String(atualizado.estoque_minimo))
      onSalvo(atualizado)
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Não foi possível salvar.')
    } finally {
      setSalvando(false)
    }
  }

  const campo = (rotulo: string, valor: string, definir: (v: string) => void, invalido: boolean) => (
    <label className="campo-inline">
      <span className="campo-inline__rotulo">{rotulo}</span>
      <input
        className="input input--sm"
        inputMode="numeric"
        value={valor}
        aria-label={`${rotulo} de ${produto.nome}`}
        aria-invalid={invalido}
        disabled={salvando}
        onChange={(e) => definir(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && alterado && valido && salvar()}
      />
    </label>
  )

  return (
    <tr>
      <td className="col-name" data-label="Produto">
        <a className="link-produto" href={linkProduto(produto.id)}>{produto.nome}</a>
        <span className="cell-sub">{produto.categoria.nome}</span>
      </td>
      <td className="num col-qty" data-label="Quantidade">{campo('Quantidade', quantidade, setQuantidade, qtd === null)}</td>
      <td className="num col-min" data-label="Mínimo">{campo('Mínimo', minimo, setMinimo, min === null)}</td>
      <td className="col-status" data-label="Situação"><SituacaoEstoque situacao={produto.situacao_estoque} /></td>
      <td className="col-actions">
        <button type="button" className="btn btn--primary btn--sm" disabled={!alterado || !valido || salvando} onClick={salvar}>
          {salvando ? 'Salvando…' : 'Salvar'}
        </button>
        {!valido && <span className="linha-erro" role="alert">Use números inteiros, 0 ou mais.</span>}
        {erro && <span className="linha-erro" role="alert">{erro}</span>}
      </td>
    </tr>
  )
}

interface Props {
  onAlterado: () => void
}

export function EstoquePage({ onAlterado }: Props) {
  const [produtos, setProdutos] = useState<Produto[] | null>(null)
  const [erro, setErro] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busca, setBusca] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    listarProdutos({}, controlador.signal)
      .then((lista) => {
        setErro('')
        setProdutos(lista)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar o estoque.')
      })
    return () => controlador.abort()
  }, [recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  function aoSalvar(atualizado: Produto) {
    setProdutos((atual) => atual && atual.map((p) => (p.id === atualizado.id ? atualizado : p)))
    setSucesso(`Estoque de “${atualizado.nome}” atualizado.`)
    onAlterado()
  }

  const termo = busca.trim().toLowerCase()
  const lista = (produtos ?? []).filter(
    (p) =>
      (filtro === 'todos' || p.situacao_estoque === filtro) &&
      (!termo || p.nome.toLowerCase().includes(termo) || p.categoria.nome.toLowerCase().includes(termo)),
  )
  const carregando = produtos === null && !erro

  return (
    <main className="page">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">Controle de estoque</h1>
          <p className="page-header__subtitle">Ajuste a quantidade e o estoque mínimo direto na tabela.</p>
        </div>
      </header>

      <section className="panel" aria-labelledby="estoque-lista">
        <div className="panel__header">
          <div className="panel__heading">
            <h2 className="panel__title" id="estoque-lista">Produtos</h2>
            {produtos && <span className="panel__count">{lista.length} {lista.length === 1 ? 'produto' : 'produtos'}</span>}
          </div>
          <div className="filters">
            <div className="segmented" role="group" aria-label="Filtrar por situação">
              {FILTROS.map(([valor, rotulo]) => (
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
            <input
              type="search"
              className="input filters__busca"
              placeholder="Buscar produto ou categoria"
              aria-label="Buscar produto ou categoria"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
        </div>

        <div aria-busy={carregando}>
          {carregando ? (
            <div className="table-wrap" role="status" aria-label="Carregando estoque">
              <table className="table table--loading table--alertas" aria-hidden="true">
                <tbody>
                  {Array.from({ length: 5 }, (_, i) => (
                    <tr key={i}>
                      <td className="col-name"><span className="skeleton" style={{ width: `${60 - i * 5}%` }} /></td>
                      <td className="col-qty"><span className="skeleton" style={{ width: 50 }} /></td>
                      <td className="col-min"><span className="skeleton" style={{ width: 50 }} /></td>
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
              <h3 className="empty__title">Não foi possível carregar o estoque</h3>
              <p className="empty__text">{erro}</p>
              <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
                <IconeRecarregar tamanho={15} />
                Tentar novamente
              </button>
            </div>
          ) : lista.length === 0 ? (
            <div className="empty">
              <span className="empty__icon empty__icon--ok"><IconeCheck tamanho={22} /></span>
              <h3 className="empty__title">{produtos?.length ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}</h3>
              <p className="empty__text">
                {produtos?.length ? 'Ajuste o filtro ou a busca.' : 'Cadastre produtos na página Produtos.'}
              </p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table table--alertas table--estoque">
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
                    <LinhaEstoque key={p.id} produto={p} onSalvo={aoSalvar} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </main>
  )
}
