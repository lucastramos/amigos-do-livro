import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ChevronRight, MessageCircle, PartyPopper } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { useAuth } from '../context/AuthContext'
import { date, money } from '../lib/format'
import { orderWhatsappLink } from '../lib/whatsapp'
import { OrderSummary, StatusBadge } from '../components/OrderView'
import { Alert, Empty, PageTitle, Spinner } from '../components/ui'
import type { Order } from '../types'

export function OrdersList() {
  const { session } = useAuth()
  const { data, loading, error } = useAsync(async () => {
    const { data, error } = await supabase.from('orders').select('*, order_items(id, quantity)')
      .eq('user_id', session!.user.id).order('created_at', { ascending: false })
    if (error) throw error
    return data as Order[]
  }, [session?.user.id])

  return (
    <>
      <PageTitle sub={<Link to="/conta" className="text-forest hover:underline">Editar meus dados</Link>}>Meus pedidos</PageTitle>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data?.length === 0 && <Empty title="Você ainda não fez pedidos"><Link to="/catalogo" className="text-forest underline">Explorar catálogo</Link></Empty>}
      <ul className="space-y-3">
        {data?.map(o => (
          <li key={o.id}>
            <Link to={`/pedidos/${o.id}`} className="card flex items-center gap-4 p-4 hover:border-forest/40">
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">#{o.code}</span><StatusBadge status={o.status} /></div>
                <p className="mt-1 text-xs text-ink/60">{date(o.created_at)} · {o.order_items?.reduce((n, i) => n + i.quantity, 0)} item(ns)</p>
              </div>
              <span className="font-semibold">{money(o.total)}</span>
              <ChevronRight className="size-4 text-ink/40" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}

export function OrderDetail() {
  const { id = '' } = useParams()
  const [params] = useSearchParams()
  const isNew = params.get('novo') === '1'
  const { data, loading, error } = useAsync(async () => {
    const { data, error } = await supabase.from('orders').select('*, order_items(*)').eq('id', id).maybeSingle()
    if (error) throw error
    return data as Order | null
  }, [id])

  if (loading) return <Spinner />
  if (error) return <><Alert>{error}</Alert><Link to="/pedidos" className="mt-4 inline-flex min-h-11 items-center link-underline">Ver meus pedidos</Link></>
  if (!data) return <Empty page title="Pedido não encontrado"><Link to="/pedidos" className="link-underline">Ver meus pedidos</Link></Empty>

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {isNew && (
        <div className="card flex flex-col items-start gap-3 border-forest/30 bg-forest/5 p-5 sm:flex-row sm:items-center">
          <PartyPopper className="size-8 text-forest" />
          <div className="flex-1">
            <p className="font-serif text-xl">Pedido recebido!</p>
            <p className="text-sm text-ink/70">Envie o resumo pelo WhatsApp para agilizar a confirmação e o pagamento.</p>
          </div>
          <a href={orderWhatsappLink(data)} target="_blank" rel="noreferrer" className="btn-primary"><MessageCircle className="size-4" /> Enviar no WhatsApp</a>
        </div>
      )}
      <OrderSummary order={data} />
      {!isNew && data.status !== 'cancelado' && data.status !== 'concluido' && (
        <a href={orderWhatsappLink(data)} target="_blank" rel="noreferrer" className="btn-outline"><MessageCircle className="size-4" /> Falar sobre este pedido</a>
      )}
      <Link to="/pedidos" className="block text-sm text-forest hover:underline">← Todos os pedidos</Link>
    </div>
  )
}
