import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { Categoria, CategoriaEntrada } from '../types'
import { ApiError } from '../services/http'
import { IconeAlerta, IconeFechar } from './Icones'

interface Props {
  /** Categoria em edição; undefined = nova categoria. */
  categoria?: Categoria
  onSalvar: (dados: CategoriaEntrada) => Promise<void>
  onCancelar: () => void
}

export function CategoriaForm({ categoria, onSalvar, onCancelar }: Props) {
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [descricao, setDescricao] = useState(categoria?.descricao ?? '')
  const [erroNome, setErroNome] = useState('')
  const [erroApi, setErroApi] = useState('')
  const [salvando, setSalvando] = useState(false)
  const nomeRef = useRef<HTMLInputElement>(null)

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

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (salvando) return
    setErroApi('')
    const nomeLimpo = nome.trim()
    if (!nomeLimpo) {
      setErroNome('Informe o nome da categoria.')
      nomeRef.current?.focus()
      return
    }
    setSalvando(true)
    try {
      await onSalvar({ nome: nomeLimpo, descricao: descricao.trim() || null })
    } catch (erro) {
      setErroApi(erro instanceof ApiError ? erro.message : 'Erro inesperado ao salvar a categoria.')
      setSalvando(false)
    }
  }

  const titulo = categoria ? 'Editar categoria' : 'Nova categoria'

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !salvando && onCancelar()}>
      <form
        className="modal"
        onSubmit={enviar}
        noValidate
        role="dialog"
        aria-modal="true"
        aria-labelledby="categoria-titulo"
      >
        <div className="modal__header">
          <div>
            <h2 className="modal__title" id="categoria-titulo">{titulo}</h2>
            <p className="modal__subtitle">
              {categoria
                ? `${categoria.quantidade_produtos} ${categoria.quantidade_produtos === 1 ? 'produto associado' : 'produtos associados'}`
                : 'Agrupe seus produtos para filtrar e analisar melhor.'}
            </p>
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
            <label htmlFor="categoria-nome">Nome da categoria</label>
            <input
              id="categoria-nome"
              ref={nomeRef}
              className="input"
              value={nome}
              onChange={(e) => {
                setNome(e.target.value)
                if (erroNome) setErroNome('')
              }}
              maxLength={60}
              autoComplete="off"
              aria-invalid={!!erroNome}
              placeholder="Ex.: Periféricos"
              disabled={salvando}
            />
            {erroNome && (
              <span className="field__error">
                <IconeAlerta tamanho={13} />
                {erroNome}
              </span>
            )}
          </div>

          <div className="field">
            <label htmlFor="categoria-descricao">Descrição <span className="field__optional">(opcional)</span></label>
            <textarea
              id="categoria-descricao"
              className="input textarea"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              maxLength={255}
              rows={3}
              placeholder="Ex.: Mouse, teclado, headset e webcam"
              disabled={salvando}
            />
          </div>
        </div>

        <div className="modal__footer">
          <button type="button" className="btn btn--secondary" onClick={onCancelar} disabled={salvando}>
            Cancelar
          </button>
          <button type="submit" className="btn btn--primary" disabled={salvando} aria-busy={salvando}>
            {salvando && <span className="spinner spinner--light" aria-hidden="true" />}
            {salvando ? 'Salvando…' : categoria ? 'Salvar alterações' : 'Criar categoria'}
          </button>
        </div>
      </form>
    </div>
  )
}
