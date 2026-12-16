import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent as ReactKeyboardEvent } from 'react'
import type { Produto, ProdutoEntrada } from '../types'
import { formatarData, lerInteiro, lerPreco } from '../utils/formatar'
import { ApiError } from '../services/produtosApi'
import { useCategorias } from '../hooks/useCategorias'
import { IconeAlerta, IconeFechar } from './Icones'

interface Props {
  /** Produto em edição; undefined = cadastro de um novo. */
  produto?: Produto
  onSalvar: (dados: ProdutoEntrada) => Promise<void>
  onCancelar: () => void
}

interface Erros {
  nome?: string
  preco?: string
  quantidade?: string
  estoqueMinimo?: string
}

export function ProdutoForm({ produto, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [preco, setPreco] = useState(produto ? Number(produto.preco).toFixed(2).replace('.', ',') : '')
  const [ativo, setAtivo] = useState(produto?.ativo ?? true)
  const [quantidade, setQuantidade] = useState(String(produto?.quantidade ?? 0))
  const [estoqueMinimo, setEstoqueMinimo] = useState(String(produto?.estoque_minimo ?? 5))
  const [categoriaEscolhida, setCategoriaEscolhida] = useState(produto ? String(produto.categoria.id) : '')
  const { categorias, carregando: carregandoCategorias, erro: erroCategorias } = useCategorias()
  // Cadastro novo: começa em "Sem categoria" até o usuário escolher outra.
  const padrao = categorias.find((c) => c.nome === 'Sem categoria')
  const categoriaId = categoriaEscolhida || (padrao ? String(padrao.id) : '')
  const [erros, setErros] = useState<Erros>({})
  const [erroApi, setErroApi] = useState('')
  const [salvando, setSalvando] = useState(false)
  const nomeRef = useRef<HTMLInputElement>(null)
  const precoRef = useRef<HTMLInputElement>(null)
  const modalRef = useRef<HTMLFormElement>(null)

  // Foco no primeiro campo ao abrir; devolve o foco a quem abriu ao fechar.
  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    nomeRef.current?.focus()
    document.body.classList.add('no-scroll')
    return () => {
      document.body.classList.remove('no-scroll')
      anterior?.focus?.()
    }
  }, [])

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvando) onCancelar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onCancelar, salvando])

  // Mantém o Tab dentro do modal.
  function prenderFoco(e: ReactKeyboardEvent) {
    if (e.key !== 'Tab' || !modalRef.current) return
    const focaveis = modalRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled)',
    )
    if (focaveis.length === 0) return
    const primeiro = focaveis[0]
    const ultimo = focaveis[focaveis.length - 1]
    if (e.shiftKey && document.activeElement === primeiro) {
      e.preventDefault()
      ultimo.focus()
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault()
      primeiro.focus()
    }
  }

  function validar(): ProdutoEntrada | null {
    const novos: Erros = {}
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) novos.nome = 'Informe o nome do produto.'
    else if (nomeLimpo.length > 100) novos.nome = 'O nome deve ter no máximo 100 caracteres.'

    const valor = lerPreco(preco)
    if (!preco.trim()) novos.preco = 'Informe o preço.'
    else if (valor === null) novos.preco = 'Preço inválido. Use números, com até 2 casas decimais (ex.: 19,90).'
    else if (valor <= 0) novos.preco = 'O preço deve ser maior que zero.'

    const qtd = lerInteiro(quantidade)
    if (qtd === null) novos.quantidade = 'Informe um número inteiro, zero ou maior.'
    const minimo = lerInteiro(estoqueMinimo)
    if (minimo === null) novos.estoqueMinimo = 'Informe um número inteiro, zero ou maior.'

    setErros(novos)
    if (novos.nome) nomeRef.current?.focus()
    else if (novos.preco) precoRef.current?.focus()
    if (Object.keys(novos).length > 0 || valor === null || qtd === null || minimo === null) return null
    return {
      nome: nomeLimpo,
      preco: valor,
      ativo,
      quantidade: qtd,
      estoque_minimo: minimo,
      categoria_id: categoriaId ? Number(categoriaId) : undefined,
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (salvando) return
    setErroApi('')
    const dados = validar()
    if (!dados) return
    setSalvando(true)
    try {
      await onSalvar(dados)
    } catch (erro) {
      setErroApi(erro instanceof ApiError ? erro.message : 'Erro inesperado ao salvar o produto.')
      setSalvando(false)
    }
  }

  const titulo = produto ? 'Editar produto' : 'Novo produto'
  const subtitulo = produto
    ? `Produto #${produto.id} · cadastrado em ${formatarData(produto.data_cadastro)}`
    : 'Preencha os dados para cadastrar um produto.'

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !salvando && onCancelar()}>
      <form
        ref={modalRef}
        className="modal"
        onSubmit={enviar}
        onKeyDown={prenderFoco}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-titulo"
        aria-describedby="modal-subtitulo"
      >
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="modal-titulo">{titulo}</h2>
            <p className="modal__subtitle" id="modal-subtitulo">{subtitulo}</p>
          </div>
          <button type="button" className="icon-btn" onClick={onCancelar} disabled={salvando} aria-label="Fechar">
            <IconeFechar />
          </button>
        </div>

        <div className="modal__body">
          {erroApi && (
            <div className="alert alert--error" role="alert">
              <IconeAlerta tamanho={16} />
              <span>{erroApi}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="nome">Nome do produto</label>
            <input
              id="nome"
              ref={nomeRef}
              className="input"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value)
                if (erros.nome) setErros((v) => ({ ...v, nome: undefined }))
              }}
              maxLength={100}
              autoComplete="off"
              aria-invalid={!!erros.nome}
              aria-describedby={erros.nome ? 'nome-erro' : undefined}
              placeholder="Ex.: Teclado mecânico"
              disabled={salvando}
            />
            {erros.nome && (
              <span className="field__error" id="nome-erro">
                <IconeAlerta tamanho={13} />
                {erros.nome}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="preco">Preço</label>
            <div className={`input-group${erros.preco ? ' is-invalid' : ''}`}>
              <span className="input-group__addon" aria-hidden="true">R$</span>
              <input
                id="preco"
                ref={precoRef}
                className="input"
                value={preco}
                onChange={(e) => {
                  setPreco(e.target.value)
                  if (erros.preco) setErros((v) => ({ ...v, preco: undefined }))
                }}
                inputMode="decimal"
                autoComplete="off"
                aria-invalid={!!erros.preco}
                aria-describedby={erros.preco ? 'preco-erro' : 'preco-dica'}
                placeholder="0,00"
                disabled={salvando}
              />
            </div>
            {erros.preco ? (
              <span className="field__error" id="preco-erro">
                <IconeAlerta tamanho={13} />
                {erros.preco}
              </span>
            ) : (
              <span className="field__hint" id="preco-dica">Use vírgula para os centavos (ex.: 19,90).</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="categoria">Categoria</label>
            <select
              id="categoria"
              className="input select"
              value={categoriaId}
              onChange={(e) => setCategoriaEscolhida(e.target.value)}
              disabled={salvando || carregandoCategorias}
            >
              {carregandoCategorias && <option value="">Carregando categorias…</option>}
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>{c.nome}</option>
              ))}
            </select>
            {erroCategorias && (
              <span className="field__error">
                <IconeAlerta tamanho={13} />
                Não foi possível carregar as categorias. {produto ? 'A categoria atual será mantida.' : 'O produto irá para “Sem categoria”.'}
              </span>
            )}
          </div>

          <div className="field-row">
            <div className="field">
              <label htmlFor="quantidade">Quantidade em estoque</label>
              <input
                id="quantidade"
                className="input"
                value={quantidade}
                onChange={(e) => {
                  setQuantidade(e.target.value)
                  if (erros.quantidade) setErros((v) => ({ ...v, quantidade: undefined }))
                }}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={!!erros.quantidade}
                disabled={salvando}
              />
              {erros.quantidade && (
                <span className="field__error">
                  <IconeAlerta tamanho={13} />
                  {erros.quantidade}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="estoque-minimo">Estoque mínimo</label>
              <input
                id="estoque-minimo"
                className="input"
                value={estoqueMinimo}
                onChange={(e) => {
                  setEstoqueMinimo(e.target.value)
                  if (erros.estoqueMinimo) setErros((v) => ({ ...v, estoqueMinimo: undefined }))
                }}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={!!erros.estoqueMinimo}
                disabled={salvando}
              />
              {erros.estoqueMinimo && (
                <span className="field__error">
                  <IconeAlerta tamanho={13} />
                  {erros.estoqueMinimo}
                </span>
              )}
            </div>
          </div>
          <span className="field__hint field__hint--block">
            O alerta de estoque baixo dispara quando a quantidade é menor ou igual ao mínimo.
          </span>

          <label className="switch-row" htmlFor="ativo">
            <span>
              <span className="switch-row__label">Produto ativo</span>
              <span className="switch-row__hint">
                {ativo ? 'Disponível no catálogo.' : 'Continua cadastrado, mas marcado como inativo.'}
              </span>
            </span>
            <input
              id="ativo"
              type="checkbox"
              role="switch"
              className="switch"
              checked={ativo}
              onChange={(e) => setAtivo(e.target.checked)}
              disabled={salvando}
            />
          </label>
        </div>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primary" disabled={salvando} aria-busy={salvando}>
            {salvando && <span className="spinner spinner--light" aria-hidden="true" />}
            {salvando ? 'Salvando…' : produto ? 'Salvar alterações' : 'Cadastrar produto'}
          </button>
        </div>
      </form>
    </div>
  )
}
