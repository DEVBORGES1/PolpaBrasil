import { IconeFechar, IconeSucesso } from './Icones'

interface Props {
  mensagem: string
  onFechar: () => void
}

/** Aviso de sucesso no canto da tela (some sozinho após alguns segundos). */
export function Toast({ mensagem, onFechar }: Props) {
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {mensagem && (
        <div className="toast">
          <span className="toast__icon"><IconeSucesso tamanho={16} /></span>
          <span className="toast__text">{mensagem}</span>
          <button type="button" className="icon-btn icon-btn--sm" onClick={onFechar} aria-label="Fechar aviso">
            <IconeFechar tamanho={14} />
          </button>
        </div>
      )}
    </div>
  )
}
