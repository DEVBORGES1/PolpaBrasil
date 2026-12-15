import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Produto, ProdutoEntrada } from '../types'
import { lerPreco } from '../utils/formatar'
import { ApiError } from '../services/produtosApi'

interface Props {
  /** Produto em edição; undefined = cadastro de um novo. */
  produto?: Produto
  onSalvar: (dados: ProdutoEntrada) => Promise<void>
  onCancelar: () => void
}

interface Erros {
  nome?: string
  preco?: string
}

export function ProdutoForm({ produto, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [preco, setPreco] = useState(produto ? String(produto.preco).replace('.', ',') : '')
  const [ativo, setAtivo] = useState(produto?.ativo ?? true)
  const [erros, setErros] = useState<Erros>({})
  const [erroApi, setErroApi] = useState('')
  const [salvando, setSalvando] = useState(false)
  const nomeRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    nomeRef.current?.focus()
  }, [])

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !salvando) onCancelar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onCancelar, salvando])

  function validar(): ProdutoEntrada | null {
    const novos: Erros = {}
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) novos.nome = 'Informe o nome do produto.'
    else if (nomeLimpo.length > 100) novos.nome = 'O nome deve ter no máximo 100 caracteres.'

    const valor = lerPreco(preco)
    if (!preco.trim()) novos.preco = 'Informe o preço.'
    else if (valor === null) novos.preco = 'Preço inválido. Use números, com até 2 casas decimais (ex.: 19,90).'
    else if (valor <= 0) novos.preco = 'O preço deve ser maior que zero.'

    setErros(novos)
    if (Object.keys(novos).length > 0 || valor === null) return null
    return { nome: nomeLimpo, preco: valor, ativo }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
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

  const titulo = produto ? `Editar produto #${produto.id}` : 'Novo produto'

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !salvando && onCancelar()}>
      <form className="modal" onSubmit={enviar} noValidate role="dialog" aria-modal="true" aria-label={titulo}>
        <h2 className="modal__title">{titulo}</h2>

        {erroApi && <div className="alert alert--error" role="alert">{erroApi}</div>}

        <div className="field">
          <label htmlFor="nome">Nome</label>
          <input
            id="nome"
            ref={nomeRef}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={100}
            aria-invalid={!!erros.nome}
            placeholder="Ex.: Teclado mecânico"
          />
          {erros.nome && <span className="field__error">{erros.nome}</span>}
        </div>

        <div className="field">
          <label htmlFor="preco">Preço (R$)</label>
          <input
            id="preco"
            value={preco}
            onChange={(e) => setPreco(e.target.value)}
            inputMode="decimal"
            aria-invalid={!!erros.preco}
            placeholder="0,00"
          />
          {erros.preco && <span className="field__error">{erros.preco}</span>}
        </div>

        <label className="check">
          <input type="checkbox" checked={ativo} onChange={(e) => setAtivo(e.target.checked)} />
          Produto ativo
        </label>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primary" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  )
}
