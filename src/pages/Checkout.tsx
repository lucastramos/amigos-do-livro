import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Store, Truck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { errMsg, money } from '../lib/format'
import { shippingFor } from '../lib/shipping'
import { PAYMENT_METHODS, STORE } from '../config'
import { Alert, Empty, PageTitle } from '../components/ui'
import type { Address, Order } from '../types'

const EMPTY_ADDR: Address = { cep: '', street: '', number: '', complement: '', district: '', city: '', state: '' }
const ADDR_KEY = 'livraria:endereco'

export default function Checkout() {
  const { items, subtotal, clear } = useCart()
  const { profile } = useAuth()
  const nav = useNavigate()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<'entrega' | 'retirada'>('entrega')
  const [addr, setAddr] = useState<Address>(() => {
    try { return { ...EMPTY_ADDR, ...JSON.parse(localStorage.getItem(ADDR_KEY) ?? '{}') } } catch { return EMPTY_ADDR }
  })
  const [payment, setPayment] = useState<string>(PAYMENT_METHODS[0].id)
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [cepMsg, setCepMsg] = useState<string | null>(null)

  useEffect(() => {
    if (profile) {
      setName(n => n || profile.full_name || '')
      setPhone(p => p || profile.phone || '')
    }
  }, [profile])

  if (items.length === 0) return <Empty page title="Seu carrinho está vazio"><Link to="/catalogo" className="text-forest underline">Explorar catálogo</Link></Empty>

  const shipping = shippingFor(method, subtotal)
  const total = subtotal + shipping
  const setA = (k: keyof Address) => (e: React.ChangeEvent<HTMLInputElement>) => setAddr(a => ({ ...a, [k]: e.target.value }))

  async function lookupCep() {
    const cep = addr.cep.replace(/\D/g, '')
    if (cep.length !== 8) return
    setCepMsg('Buscando CEP…')
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`)
      const d = await r.json()
      if (d.erro) { setCepMsg('CEP não encontrado. Preencha manualmente.'); return }
      setAddr(a => ({ ...a, street: d.logradouro || a.street, district: d.bairro || a.district, city: d.localidade || a.city, state: d.uf || a.state }))
      setCepMsg(null)
    } catch { setCepMsg('Não foi possível buscar o CEP. Preencha manualmente.') }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setError(null)
    try {
      const { data, error } = await supabase.rpc('create_order', {
        items: items.map(i => ({ book_id: i.book_id, quantity: i.quantity })),
        p_delivery_method: method,
        p_address: method === 'entrega' ? addr : null,
        p_payment_method: payment,
        p_customer_name: name.trim(),
        p_customer_phone: phone.trim(),
        p_notes: notes.trim() || null,
      })
      if (error) throw error
      const order = data as Order
      if (method === 'entrega') { try { localStorage.setItem(ADDR_KEY, JSON.stringify(addr)) } catch { /* ignore */ } }
      if (profile && (!profile.phone || !profile.full_name)) {
        await supabase.from('profiles').update({ full_name: profile.full_name || name, phone: profile.phone || phone }).eq('id', profile.id)
      }
      clear()
      nav(`/pedidos/${order.id}?novo=1`, { replace: true })
    } catch (err) {
      setError(errMsg(err))
    } finally { setBusy(false) }
  }

  return (
    <>
      <PageTitle>Finalizar pedido</PageTitle>
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <fieldset className="card space-y-4 p-5">
            <legend className="px-1 font-serif text-lg">Seus dados</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className="label">Nome</span><input required className="input" value={name} onChange={e => setName(e.target.value)} /></label>
              <label className="block"><span className="label">WhatsApp</span><input required className="input" inputMode="tel" value={phone} onChange={e => setPhone(e.target.value)} /></label>
            </div>
          </fieldset>

          <fieldset className="card space-y-4 p-5">
            <legend className="px-1 font-serif text-lg">Entrega</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {([
                { id: 'entrega', icon: Truck, t: 'Receber em casa', d: shippingFor('entrega', subtotal) === 0 ? 'Frete grátis' : money(STORE.shippingFee) },
                { id: 'retirada', icon: Store, t: 'Retirar na loja', d: 'Grátis' },
              ] as const).map(o => (
                <label key={o.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${method === o.id ? 'border-forest bg-forest/5' : 'border-ink/15'}`}>
                  <input type="radio" name="method" className="accent-forest" checked={method === o.id} onChange={() => setMethod(o.id)} />
                  <o.icon className="size-5 text-forest" />
                  <span><span className="block text-sm font-medium">{o.t}</span><span className="text-xs text-ink/60">{o.d}</span></span>
                </label>
              ))}
            </div>
            {method === 'retirada' ? (
              <p className="text-sm text-ink/70">Retire em: <strong>{STORE.address}</strong> · {STORE.hours}. Avisamos quando estiver pronto.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-6">
                <label className="block sm:col-span-2"><span className="label">CEP</span><input required className="input" inputMode="numeric" value={addr.cep} onChange={setA('cep')} onBlur={lookupCep} /></label>
                <label className="block sm:col-span-4"><span className="label">Rua</span><input required className="input" value={addr.street} onChange={setA('street')} /></label>
                <label className="block sm:col-span-2"><span className="label">Número</span><input required className="input" value={addr.number} onChange={setA('number')} /></label>
                <label className="block sm:col-span-4"><span className="label">Complemento</span><input className="input" value={addr.complement} onChange={setA('complement')} /></label>
                <label className="block sm:col-span-3"><span className="label">Bairro</span><input required className="input" value={addr.district} onChange={setA('district')} /></label>
                <label className="block sm:col-span-2"><span className="label">Cidade</span><input required className="input" value={addr.city} onChange={setA('city')} /></label>
                <label className="block sm:col-span-1"><span className="label">UF</span><input required maxLength={2} className="input uppercase" value={addr.state} onChange={setA('state')} /></label>
                {cepMsg && <p className="text-xs text-ink/60 sm:col-span-6">{cepMsg}</p>}
              </div>
            )}
          </fieldset>

          <fieldset className="card space-y-3 p-5">
            <legend className="px-1 font-serif text-lg">Pagamento</legend>
            {PAYMENT_METHODS.map(p => (
              <label key={p.id} className="flex items-center gap-2 text-sm">
                <input type="radio" name="payment" className="accent-forest" checked={payment === p.id} onChange={() => setPayment(p.id)} /> {p.label}
              </label>
            ))}
            <label className="block"><span className="label mt-2">Observações (opcional)</span>
              <textarea className="input min-h-20" maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Ex.: embrulhar para presente" /></label>
          </fieldset>
        </div>

        <aside className="card h-fit space-y-3 p-5 lg:sticky lg:top-24">
          <p className="font-serif text-lg">Resumo</p>
          <ul className="space-y-1.5 text-sm">
            {items.map(i => (
              <li key={i.book_id} className="flex justify-between gap-3"><span className="line-clamp-1">{i.quantity}× {i.title}</span><span>{money(i.unit_price * i.quantity)}</span></li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-ink/10 pt-3 text-sm">
            <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="flex justify-between"><span>Frete</span><span>{shipping ? money(shipping) : 'Grátis'}</span></div>
            <div className="flex justify-between text-base font-semibold"><span>Total</span><span>{money(total)}</span></div>
          </div>
          {error && <Alert>{error}</Alert>}
          <button disabled={busy} className="btn-primary w-full">{busy ? 'Enviando…' : 'Confirmar pedido'}</button>
          <Link to="/carrinho" className="flex min-h-11 items-center justify-center text-sm font-semibold text-forest hover:underline">Voltar ao carrinho</Link>
          <p className="text-xs text-ink/50">Preços e estoque são confirmados no momento do pedido.</p>
        </aside>
      </form>
    </>
  )
}
