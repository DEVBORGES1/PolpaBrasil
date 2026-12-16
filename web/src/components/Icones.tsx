import type { ReactNode, SVGProps } from 'react'

// Ícones em SVG inline (traço), sem bibliotecas externas.
type Props = SVGProps<SVGSVGElement> & { tamanho?: number }

function Icone({ tamanho = 18, children, ...resto }: Props & { children: ReactNode }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...resto}
    >
      {children}
    </svg>
  )
}

export const IconeCaixa = (p: Props) => (
  <Icone {...p}>
    <path d="M21 8 12 3 3 8v8l9 5 9-5z" />
    <path d="m3 8 9 5 9-5M12 13v8" />
  </Icone>
)

export const IconeCheck = (p: Props) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </Icone>
)

export const IconeMoeda = (p: Props) => (
  <Icone {...p}>
    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </Icone>
)

export const IconeMais = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icone>
)

export const IconeBusca = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Icone>
)

export const IconeEditar = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
  </Icone>
)

export const IconeFechar = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M18 6 6 18M6 6l12 12" />
  </Icone>
)

export const IconeMenu = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </Icone>
)

export const IconeAlerta = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </Icone>
)

export const IconeRecarregar = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M21 12a9 9 0 1 1-2.64-6.36L21 8" />
    <path d="M21 3v5h-5" />
  </Icone>
)

export const IconeSucesso = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M20 6 9 17l-5-5" />
  </Icone>
)

export const IconeLixeira = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1L5 6M10 11v6M14 11v6" />
  </Icone>
)

export const IconeGrade =(p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </Icone>
)

export const IconeLista = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
  </Icone>
)

export const IconeGrafico =(p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Icone>
)

export const IconeOlho =(p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </Icone>
)

export const IconeVoltar = (p: Props) => (
  <Icone strokeWidth={2} {...p}>
    <path d="M19 12H5M12 19l-7-7 7-7" />
  </Icone>
)

export const IconeTag =(p: Props) => (
  <Icone {...p}>
    <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
    <path d="M7.5 7.5h.01" />
  </Icone>
)

export const IconeTriangulo =(p: Props) => (
  <Icone {...p}>
    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9v4M12 17h.01" />
  </Icone>
)

export const IconeBloqueado = (p: Props) => (
  <Icone {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m5.6 5.6 12.8 12.8" />
  </Icone>
)

/** Marca do sistema: cubo sobre quadrado azul. */
export function Logo({ tamanho = 32 }: { tamanho?: number }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="#2563EB" />
      <path
        d="M9 12.5 16 9l7 3.5v7L16 23l-7-3.5zM9 12.5 16 16l7-3.5M16 16v7"
        fill="none"
        stroke="#fff"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  )
}
