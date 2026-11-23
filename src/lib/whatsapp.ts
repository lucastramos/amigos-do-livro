import { STORE, PAYMENT_METHODS } from '../config'
import type { Order } from '../types'
import { money } from './format'

export function orderWhatsappLink(order: Order) {
  const pay = PAYMENT_METHODS.find(p => p.id === order.payment_method)?.label ?? order.payment_method
  const lines = [
    `Olá! Acabei de fazer o pedido *#${order.code}* no site.`,
    '',
    ...(order.order_items ?? []).map(i => `• ${i.quantity}x ${i.title} — ${money(i.unit_price * i.quantity)}`),
    '',
    `Subtotal: ${money(order.subtotal)}`,
    `Frete: ${order.shipping > 0 ? money(order.shipping) : 'grátis'}`,
    `*Total: ${money(order.total)}*`,
    '',
    `Entrega: ${order.delivery_method === 'retirada' ? 'Retirada na loja' : 'Entrega no endereço'}`,
    ...(order.address ? [`${order.address.street}, ${order.address.number}${order.address.complement ? ' - ' + order.address.complement : ''} · ${order.address.district} · ${order.address.city}/${order.address.state} · CEP ${order.address.cep}`] : []),
    `Pagamento: ${pay}`,
    `Nome: ${order.customer_name}`,
  ]
  return `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}
