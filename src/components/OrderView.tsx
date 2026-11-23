import type { Order } from '../types'
import { PAYMENT_METHODS } from '../config'
import { date, money, STATUS_COLOR, STATUS_LABEL } from '../lib/format'

export function StatusBadge({ status }: { status: Order['status'] }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_COLOR[status]}`}>{STATUS_LABEL[status]}</span>
}

export function OrderSummary({ order }: { order: Order }) {
  const pay = PAYMENT_METHODS.find(p => p.id === order.payment_method)?.label ?? order.payment_method
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-serif text-2xl">Pedido #{order.code}</h2>
        <StatusBadge status={order.status} />
        <span className="text-sm text-ink/50">{date(order.created_at)}</span>
      </div>
      <ul className="card divide-y divide-ink/10">
        {order.order_items?.map(i => (
          <li key={i.id} className="flex justify-between gap-3 p-3 text-sm">
            <span><span className="font-medium">{i.quantity}× {i.title}</span><span className="block text-xs text-ink/50">{i.author} · {money(i.unit_price)} cada</span></span>
            <span className="font-medium">{money(i.unit_price * i.quantity)}</span>
          </li>
        ))}
        <li className="space-y-1 p-3 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{money(order.subtotal)}</span></div>
          <div className="flex justify-between"><span>Frete</span><span>{order.shipping > 0 ? money(order.shipping) : 'Grátis'}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span>{money(order.total)}</span></div>
        </li>
      </ul>
      <div className="grid gap-4 text-sm sm:grid-cols-3">
        <div><p className="text-ink/50">Cliente</p><p>{order.customer_name}</p><p>{order.customer_phone}</p></div>
        <div><p className="text-ink/50">{order.delivery_method === 'retirada' ? 'Retirada na loja' : 'Entrega'}</p>
          {order.address && <p>{order.address.street}, {order.address.number}{order.address.complement ? ` – ${order.address.complement}` : ''}<br />{order.address.district} · {order.address.city}/{order.address.state}<br />CEP {order.address.cep}</p>}
        </div>
        <div><p className="text-ink/50">Pagamento</p><p>{pay}</p></div>
      </div>
      {order.notes && <p className="text-sm"><span className="text-ink/50">Observações: </span>{order.notes}</p>}
    </div>
  )
}
