import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAsync } from '../../lib/useAsync'
import { money } from '../../lib/format'
import { Alert, Spinner } from '../../components/ui'
import { StatusBadge } from '../../components/OrderView'
import type { Book, Order } from '../../types'

export default function Dashboard() {
  const { data, loading, error } = useAsync(async () => {
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)
    const [open, month, low, recent] = await Promise.all([
      supabase.from('orders').select('id', { count: 'exact', head: true })
        .in('status', ['recebido', 'aguardando_pagamento', 'pago', 'em_separacao']),
      supabase.from('orders').select('total').neq('status', 'cancelado').gte('created_at', monthStart.toISOString()),
      supabase.from('books').select('id, title, author, stock').eq('active', true).lte('stock', 2).order('stock').limit(10),
      supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(6),
    ])
    for (const r of [open, month, low, recent]) if (r.error) throw r.error
    const monthOrders = (month.data ?? []) as { total: number }[]
    return {
      open: open.count ?? 0,
      monthCount: monthOrders.length,
      monthTotal: monthOrders.reduce((s, o) => s + Number(o.total), 0),
      low: (low.data ?? []) as Pick<Book, 'id' | 'title' | 'author' | 'stock'>[],
      recent: (recent.data ?? []) as Order[],
    }
  }, [])

  if (loading) return <Spinner />
  if (error) return <Alert>{error}</Alert>
  if (!data) return null

  const stats = [
    { label: 'Pedidos em aberto', value: String(data.open) },
    { label: 'Pedidos no mês', value: String(data.monthCount) },
    { label: 'Vendido no mês', value: money(data.monthTotal) },
  ]

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(s => (
          <div key={s.label} className="card p-5"><p className="text-sm text-ink/60">{s.label}</p><p className="mt-1 text-3xl font-semibold">{s.value}</p></div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="mb-3 flex justify-between"><h2 className="font-serif text-lg">Últimos pedidos</h2><Link to="/admin/pedidos" className="text-sm text-forest hover:underline">Ver todos</Link></div>
          {data.recent.length === 0 ? <p className="text-sm text-ink/60">Nenhum pedido ainda.</p> : (
            <ul className="divide-y divide-ink/10 text-sm">
              {data.recent.map(o => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2">
                  <span>#{o.code} · {o.customer_name}</span>
                  <span className="flex items-center gap-2"><StatusBadge status={o.status} /> {money(o.total)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card p-5">
          <h2 className="mb-3 font-serif text-lg">Estoque baixo</h2>
          {data.low.length === 0 ? <p className="text-sm text-ink/60">Nenhum livro com estoque baixo.</p> : (
            <ul className="divide-y divide-ink/10 text-sm">
              {data.low.map(b => (
                <li key={b.id} className="flex justify-between gap-3 py-2">
                  <Link to={`/admin/livros/${b.id}`} className="hover:text-forest">{b.title} <span className="text-ink/50">· {b.author}</span></Link>
                  <span className={b.stock === 0 ? 'font-semibold text-clay' : ''}>{b.stock} un.</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
