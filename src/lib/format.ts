import type { Book, OrderStatus } from '../types'

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const money = (v: number) => brl.format(Number(v))

export const finalPrice = (b: Pick<Book, 'price' | 'promo_price'>) =>
  Number(b.promo_price ?? b.price)

export const date = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export const STATUS_LABEL: Record<OrderStatus, string> = {
  recebido: 'Recebido',
  aguardando_pagamento: 'Aguardando pagamento',
  pago: 'Pago',
  em_separacao: 'Em separação',
  enviado: 'Enviado',
  pronto_retirada: 'Pronto para retirada',
  concluido: 'Concluído',
  cancelado: 'Cancelado',
}

export const STATUS_COLOR: Record<OrderStatus, string> = {
  recebido: 'bg-sky-100 text-sky-800',
  aguardando_pagamento: 'bg-amber-100 text-amber-800',
  pago: 'bg-emerald-100 text-emerald-800',
  em_separacao: 'bg-indigo-100 text-indigo-800',
  enviado: 'bg-violet-100 text-violet-800',
  pronto_retirada: 'bg-teal-100 text-teal-800',
  concluido: 'bg-stone-200 text-stone-800',
  cancelado: 'bg-red-100 text-red-800',
}

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const errMsg = (e: unknown) =>
  e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : 'Erro inesperado'
