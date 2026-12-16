import { useEffect, useState } from 'react'
import { listarCategorias } from '../services/categoriasApi'
import { ApiError } from '../services/http'
import type { Categoria } from '../types'

/** Carrega as categorias da API (usado no formulário de produto e no filtro). */
export function useCategorias() {
  const [categorias, setCategorias] = useState<Categoria[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const controlador = new AbortController()
    listarCategorias(controlador.signal)
      .then((dados) => {
        setCategorias(dados)
        setCarregando(false)
      })
      .catch((e) => {
        if (e instanceof DOMException && e.name === 'AbortError') return
        setErro(e instanceof ApiError ? e.message : 'Erro inesperado ao carregar as categorias.')
        setCarregando(false)
      })
    return () => controlador.abort()
  }, [])

  return { categorias, carregando, erro }
}
