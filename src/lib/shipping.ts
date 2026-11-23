import { STORE } from '../config'

export function shippingFor(method: 'entrega' | 'retirada', subtotal: number) {
  if (method === 'retirada') return 0
  if (STORE.freeShippingFrom > 0 && subtotal >= STORE.freeShippingFrom) return 0
  return STORE.shippingFee
}
