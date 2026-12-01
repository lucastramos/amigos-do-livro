import { Link } from 'react-router-dom'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { useCart } from '../context/CartContext'
import { money } from '../lib/format'
import { STORE } from '../config'
import { BookCover } from '../components/BookCover'
import { Empty, PageTitle } from '../components/ui'

export default function Cart() {
  const { items, subtotal, setQty, remove } = useCart()

  if (items.length === 0) {
    return <Empty page title="Seu carrinho está vazio"><Link to="/catalogo" className="btn-primary mt-2">Explorar catálogo</Link></Empty>
  }

  const missing = STORE.freeShippingFrom > 0 ? STORE.freeShippingFrom - subtotal : 0

  return (
    <>
      <PageTitle>Carrinho</PageTitle>
      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <ul className="divide-y divide-ink/10 card">
          {items.map(i => (
            <li key={i.book_id} className="flex gap-4 p-4">
              <Link to={`/livro/${i.book_id}`} className="w-16 shrink-0" tabIndex={-1} aria-hidden><BookCover book={i} compact /></Link>
              <div className="flex flex-1 flex-col">
                <Link to={`/livro/${i.book_id}`} className="font-serif leading-snug hover:text-forest">{i.title}</Link>
                <p className="text-xs text-ink/60">{i.author}</p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
                  <div className="flex items-center rounded-lg border border-ink/15">
                    <button className="grid size-11 place-items-center disabled:opacity-30" disabled={i.quantity <= 1} onClick={() => setQty(i.book_id, i.quantity - 1)} aria-label="Diminuir"><Minus className="size-3.5" /></button>
                    <span className="w-8 text-center text-sm" aria-live="polite">{i.quantity}</span>
                    <button className="grid size-11 place-items-center disabled:opacity-30" disabled={i.quantity >= i.stock} onClick={() => setQty(i.book_id, i.quantity + 1)} aria-label="Aumentar"><Plus className="size-3.5" /></button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">{money(i.unit_price * i.quantity)}</span>
                    <button onClick={() => remove(i.book_id)} className="grid size-11 place-items-center text-ink/50 hover:text-clay" aria-label={`Remover ${i.title}`}><Trash2 className="size-4" /></button>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="card h-fit space-y-3 p-5">
          <div className="flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{money(subtotal)}</span></div>
          <p className="text-xs text-ink/60">
            {missing > 0 ? `Faltam ${money(missing)} para frete grátis na entrega.` : STORE.freeShippingFrom > 0 ? 'Você ganhou frete grátis na entrega!' : `Entrega: ${money(STORE.shippingFee)} · Retirada: grátis`}
          </p>
          <Link to="/checkout" className="btn-primary w-full">Finalizar pedido</Link>
          <Link to="/catalogo" className="block text-center text-sm text-forest hover:underline">Continuar comprando</Link>
        </aside>
      </div>
    </>
  )
}
