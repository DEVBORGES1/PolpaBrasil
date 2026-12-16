import { useCallback, useEffect, useState } from 'react'
import { ConfirmarExclusao } from '../components/ConfirmarExclusao'
import {
  IconeAlerta,
  IconeBloqueado,
  IconeCheck,
  IconeEditar,
  IconeLixeira,
  IconeRecarregar,
  IconeTriangulo,
  IconeVoltar,
} from '../components/Icones'
import { ProdutoForm } from '../components/ProdutoForm'
import { SituacaoEstoque } from '../components/SituacaoEstoque'
import { Toast } from '../components/Toast'
import { ApiError, atualizarProduto, excluirProduto, obterProduto } from '../services/produtosApi'
import type { Produto, ProdutoEntrada, SituacaoEstoque as Situacao } from '../types'
import { formatarData, formatarPreco } from '../utils/formatar'
import { link } from '../utils/rotas'

interface Props {
  produtoId: number
  onAlterado: () => void
}

const unidades = (n: number) => `${n} ${n === 1 ? 'unidade' : 'unidades'}`

function mensagemEstoque(p: Produto): { titulo: string; texto: string } {
  const mensagens: Record<Situacao, { titulo: string; texto: string }> = {
    normal: {
      titulo: 'Estoque normal',
      texto: `${unidades(p.quantidade)} disponíveis, acima do mínimo de ${p.estoque_minimo}.`,
    },
    baixo: {
      titulo: 'Estoque baixo',
      texto: `${unidades(p.quantidade)} disponíveis, no limite ou abaixo do mínimo de ${p.estoque_minimo}. Considere repor.`,
    },
    esgotado: { titulo: 'Produto esgotado', texto: 'Nenhuma unidade disponível em estoque.' },
  }
  return mensagens[p.situacao_estoque]
}

function IconeSituacao({ situacao }: { situacao: Situacao }) {
  if (situacao === 'esgotado') return <IconeBloqueado tamanho={20} />
  if (situacao === 'baixo') return <IconeTriangulo tamanho={20} />
  return <IconeCheck tamanho={20} />
}

/** Barra da quantidade em relação ao mínimo (o traço marca o estoque mínimo). */
function BarraEstoque({ produto }: { produto: Produto }) {
  const escala = Math.max(produto.estoque_minimo * 2, produto.quantidade, 1)
  const preenchido = (produto.quantidade / escala) * 100
  const marcador = (produto.estoque_minimo / escala) * 100
  return (
    <div className="medidor" role="img" aria-label={`${unidades(produto.quantidade)}, mínimo ${produto.estoque_minimo}`}>
      <div className="medidor__trilho">
        <div className={`medidor__preenchimento medidor__preenchimento--${produto.situacao_estoque}`} style={{ width: `${preenchido}%` }} />
        {produto.estoque_minimo > 0 && <span className="medidor__marcador" style={{ left: `${marcador}%` }} />}
      </div>
      <div className="medidor__legenda">
        <span>0</span>
        <span>Mínimo: {produto.estoque_minimo}</span>
      </div>
    </div>
  )
}

export function ProdutoDetalhePage({ produtoId, onAlterado }: Props) {
  const [produto, setProduto] = useState<Produto | null>(null)
  const [erro, setErro] = useState('')
  const [editando, setEditando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [sucesso, setSucesso] = useState('')
  const [recarregar, setRecarregar] = useState(0)

  useEffect(() => {
    const controlador = new AbortController()
    setErro('')
    obterProduto(produtoId, controlador.signal)
      .then(setProduto)
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar o produto.')
      })
    return () => controlador.abort()
  }, [produtoId, recarregar])

  useEffect(() => {
    if (!sucesso) return
    const id = setTimeout(() => setSucesso(''), 4000)
    return () => clearTimeout(id)
  }, [sucesso])

  const fechar = useCallback(() => setEditando(false), [])

  async function salvar(dados: ProdutoEntrada) {
    await atualizarProduto(produtoId, dados)
    setSucesso(`“${dados.nome}” foi atualizado com sucesso.`)
    setEditando(false)
    setRecarregar((n) => n + 1)
    onAlterado()
  }

  async function excluir() {
    await excluirProduto(produtoId)
    onAlterado()
    window.location.hash = link('produtos') // volta para a lista; o produto não existe mais
  }

  const voltar = (
    <a className="voltar" href={link('produtos')}>
      <IconeVoltar tamanho={16} />
      Voltar para produtos
    </a>
  )

  if (erro) {
    return (
      <main className="page">
        {voltar}
        <section className="panel">
          <div className="empty empty--error" role="alert">
            <span className="empty__icon"><IconeAlerta tamanho={22} /></span>
            <h3 className="empty__title">Não foi possível carregar o produto</h3>
            <p className="empty__text">{erro}</p>
            <button type="button" className="btn btn--secondary" onClick={() => setRecarregar((n) => n + 1)}>
              <IconeRecarregar tamanho={15} />
              Tentar novamente
            </button>
          </div>
        </section>
      </main>
    )
  }

  if (produto === null || produto.id !== produtoId) {
    return (
      <main className="page" aria-busy="true">
        {voltar}
        <div className="detalhe-esqueleto" role="status" aria-label="Carregando produto">
          <span className="skeleton" style={{ width: '40%', height: 28 }} />
          <span className="skeleton" style={{ width: '70%' }} />
          <span className="skeleton" style={{ width: '55%' }} />
        </div>
      </main>
    )
  }

  const { titulo, texto } = mensagemEstoque(produto)

  return (
    <main className="page">
      {voltar}

      <header className="page-header">
        <div>
          <div className="detalhe-titulo">
            <h1 className="page-header__title">{produto.nome}</h1>
            <span className={`badge ${produto.ativo ? 'badge--on' : 'badge--off'}`}>
              <span className="badge__dot" aria-hidden="true" />
              {produto.ativo ? 'Ativo' : 'Inativo'}
            </span>
          </div>
          <p className="page-header__subtitle">Produto #{produto.id} · {produto.categoria.nome}</p>
        </div>
        <div className="page-header__acoes">
          <button type="button" className="btn btn--outline btn--lg btn--perigo" onClick={() => setExcluindo(true)}>
            <IconeLixeira tamanho={16} />
            Excluir
          </button>
          <button type="button" className="btn btn--primary btn--lg" onClick={() => setEditando(true)}>
            <IconeEditar tamanho={16} />
            Editar produto
          </button>
        </div>
      </header>

      <section className={`banner-estoque banner-estoque--${produto.situacao_estoque}`} aria-label="Situação do estoque">
        <span className="banner-estoque__icone"><IconeSituacao situacao={produto.situacao_estoque} /></span>
        <div>
          <h2 className="banner-estoque__titulo">{titulo}</h2>
          <p className="banner-estoque__texto">{texto}</p>
        </div>
      </section>

      <div className="detalhe-grid">
        <section className="panel" aria-labelledby="dados-titulo">
          <div className="panel__header">
            <h2 className="panel__title" id="dados-titulo">Informações do produto</h2>
          </div>
          <dl className="dl">
            <div className="dl__linha"><dt>ID</dt><dd>#{produto.id}</dd></div>
            <div className="dl__linha"><dt>Nome</dt><dd>{produto.nome}</dd></div>
            <div className="dl__linha">
              <dt>Categoria</dt>
              <dd><a className="link-produto" href={link('produtos', { categoria: produto.categoria.id })}>{produto.categoria.nome}</a></dd>
            </div>
            <div className="dl__linha"><dt>Preço</dt><dd>{formatarPreco(produto.preco)}</dd></div>
            <div className="dl__linha">
              <dt>Status</dt>
              <dd>
                <span className={`badge ${produto.ativo ? 'badge--on' : 'badge--off'}`}>
                  <span className="badge__dot" aria-hidden="true" />
                  {produto.ativo ? 'Ativo' : 'Inativo'}
                </span>
              </dd>
            </div>
            <div className="dl__linha"><dt>Data de cadastro</dt><dd>{formatarData(produto.data_cadastro)}</dd></div>
          </dl>
        </section>

        <section className="panel" aria-labelledby="estoque-titulo">
          <div className="panel__header">
            <h2 className="panel__title" id="estoque-titulo">Estoque</h2>
            <SituacaoEstoque situacao={produto.situacao_estoque} />
          </div>
          <div className="estoque-resumo">
            <div>
              <span className="estoque-resumo__rotulo">Quantidade disponível</span>
              <span className="estoque-resumo__valor">{produto.quantidade}</span>
            </div>
            <div>
              <span className="estoque-resumo__rotulo">Estoque mínimo</span>
              <span className="estoque-resumo__valor">{produto.estoque_minimo}</span>
            </div>
            <div>
              <span className="estoque-resumo__rotulo">Valor total em estoque</span>
              <span className="estoque-resumo__valor">{formatarPreco(produto.valor_total_estoque)}</span>
            </div>
          </div>
          <BarraEstoque produto={produto} />
        </section>
      </div>

      {excluindo && <ConfirmarExclusao produto={produto} onConfirmar={excluir} onCancelar={() => setExcluindo(false)} />}
      {editando && <ProdutoForm key={produto.id} produto={produto} onSalvar={salvar} onCancelar={fechar} />}
      <Toast mensagem={sucesso} onFechar={() => setSucesso('')} />
    </main>
  )
}
