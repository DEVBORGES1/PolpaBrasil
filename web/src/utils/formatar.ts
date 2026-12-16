const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const dataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export const formatarPreco = (valor: number): string => moeda.format(valor)

export const inteiro = (n: number): string => n.toLocaleString('pt-BR')

export const formatarData =(iso: string): string => dataHora.format(new Date(iso))

/** Converte texto digitado ("12") em inteiro >= 0. Retorna null se inválido. */
export function lerInteiro(texto: string): number | null {
  const t = texto.trim()
  return /^\d+$/.test(t) ? Number(t) : null
}

/** Converte texto digitado ("1.234,56", "10,5", "10.5") em número. Retorna null se inválido. */
export function lerPreco(texto: string): number | null {
  let t = texto.replace(/R\$|\s/g, '')
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.')
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null
  return Number(t)
}
