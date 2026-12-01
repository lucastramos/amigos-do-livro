import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAsync } from '../../lib/useAsync'
import { date, errMsg, money, STATUS_LABEL } from '../../lib/format'
import { Alert, Empty, Spinner } from '../../components/ui'
import { OrderSummary, StatusBadge } from '../../components/OrderView'
import type { Order, OrderStatus } from '../../types'

const STATUSES = Object.keys(STATUS_LABEL) as OrderStatus[]

export default function AdminOrders() {
  const [filter, setFilter] = useState<OrderStatus | ''>('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  const { data, loading, error, reload } = useAsync(async () => {
    let q = supabase.from('orders').select('*, order_items(*)').order('created_at', { ascending: false }).limit(200)
    if (filter) q = q.eq('status', filter)
    const { data, error } = await q
    if (error) throw error
    return data as Order[]
  }, [filter])

  async function changeStatus(o: Order, status: OrderStatus) {
    if (status === 'cancelado' && !confirm(`Cancelar o pedido #${o.code}? O estoque dos livros será devolvido.`)) return
    setActionError(null)
    const { error } = await supabase.from('orders').update({ status }).eq('id', o.id)
    if (error) setActionError(errMsg(error)); else reload()
  }

  const phoneLink = (o: Order) => {
    const digits = o.customer_phone.replace(/\D/g, '')
    return `https://wa.me/${digits.length <= 11 ? '55' + digits : digits}?text=${encodeURIComponent(`Olá, ${o.customer_name.split(' ')[0]}! Sobre o seu pedido #${o.code}: ${STATUS_LABEL[o.status]}.`)}`
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <button onClick={() => setFilter('')} className={`rounded-full px-3 py-1 text-sm ${!filter ? 'bg-forest text-paper' : 'bg-white border border-ink/15'}`}>Todos</button>
        {STATUSES.map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-3 py-1 text-sm ${filter === s ? 'bg-forest text-paper' : 'bg-white border border-ink/15'}`}>{STATUS_LABEL[s]}</button>
        ))}
      </div>
      {actionError && <Alert>{actionError}</Alert>}
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data?.length === 0 && <Empty title="Nenhum pedido aqui" />}
      <ul className="space-y-3">
        {data?.map(o => (
          <li key={o.id} className="card">
            <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="flex w-full flex-wrap items-center gap-3 p-4 text-left">
              <span className="font-semibold">#{o.code}</span>
              <StatusBadge status={o.status} />
              <span className="text-sm">{o.customer_name}</span>
              <span className="text-xs text-ink/50">{date(o.created_at)} · {o.delivery_method === 'retirada' ? 'Retirada' : 'Entrega'}</span>
              <span className="ml-auto font-semibold">{money(o.total)}</span>
            </button>
            {openId === o.id && (
              <div className="space-y-5 border-t border-ink/10 p-4">
                <OrderSummary order={o} />
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="label">Alterar status</label>
                    <select aria-label="Alterar status" className="input w-auto" value={o.status} disabled={o.status === 'cancelado'}
                      onChange={e => changeStatus(o, e.target.value as OrderStatus)}>
                      {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                  </div>
                  <a href={phoneLink(o)} target="_blank" rel="noreferrer" className="btn-outline"><MessageCircle className="size-4" /> Avisar cliente</a>
                </div>
                {o.status === 'cancelado' && <p className="text-xs text-ink/50">Pedidos cancelados não podem ser reabertos (o estoque já foi devolvido).</p>}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
