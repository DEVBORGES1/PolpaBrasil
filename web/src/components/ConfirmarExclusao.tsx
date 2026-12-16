import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ApiError } from '../services/produtosApi'
import type { Produto } from '../types'
import { IconeAlerta, IconeLixeira } from './Icones'

interface Props {
  produto: Produto
  /** Executa a exclusão; se lançar erro, a mensagem aparece no diálogo. */
  onConfirmar: () => Promise<void>
  onCancelar: () => void
}

/** Confirmação de exclusão definitiva. O foco inicial fica em "Cancelar" (ação segura). */
export function ConfirmarExclusao({ produto, onConfirmar, onCancelar }: Props) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState('')
  const cancelarRef = useRef<HTMLButtonElement>(null)
  const caixaRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    cancelarRef.current?.focus()
    document.body.classList.add('no-scroll')
    return () => {
      document.body.classList.remove('no-scroll')
      anterior?.focus?.()
    }
  }, [])

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !excluindo) onCancelar()
    }
    window.addEventListener('keydown', aoTeclar)
    return () => window.removeEventListener('keydown', aoTeclar)
  }, [onCancelar, excluindo])

  function prenderFoco(e: ReactKeyboardEvent) {
    if (e.key !== 'Tab' || !caixaRef.current) return
    const focaveis = caixaRef.current.querySelectorAll<HTMLElement>('button:not(:disabled)')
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

  async function confirmar() {
    if (excluindo) return
    setExcluindo(true)
    setErro('')
    try {
      await onConfirmar()
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao excluir o produto.')
      setExcluindo(false)
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && !excluindo && onCancelar()}>
      <div
        ref={caixaRef}
        className="modal modal--confirmar"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="excluir-titulo"
        aria-describedby="excluir-texto"
        onKeyDown={prenderFoco}
      >
        <div className="modal__body confirmar">
          <span className="confirmar__icone"><IconeLixeira tamanho={22} /></span>
          <h2 className="modal__title" id="excluir-titulo">Excluir produto?</h2>
          <p className="confirmar__texto" id="excluir-texto">
            <strong>{produto.nome}</strong> será excluído definitivamente. Esta ação não pode ser desfeita.
          </p>
          {produto.quantidade > 0 && (
            <p className="confirmar__aviso">
              Há {produto.quantidade} {produto.quantidade === 1 ? 'unidade' : 'unidades'} em estoque deste produto.
            </p>
          )}
          {erro && (
            <div className="alert alert--error" role="alert">
              <IconeAlerta tamanho={16} />
              <span>{erro}</span>
            </div>
          )}
        </div>
        <div className="modal__footer">
          <button ref={cancelarRef} type="button" className="btn btn--secondary" onClick={onCancelar} disabled={excluindo}>
            Cancelar
          </button>
          <button type="button" className="btn btn--danger" onClick={confirmar} disabled={excluindo} aria-busy={excluindo}>
            {excluindo && <span className="spinner spinner--light" aria-hidden="true" />}
            {excluindo ? 'Excluindo…' : 'Excluir definitivamente'}
          </button>
        </div>
      </div>
    </div>
  )
}
