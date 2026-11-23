import { Link } from 'react-router-dom'
import { ArrowRight, Store, Truck, MessageCircle } from 'lucide-react'
import { STORE } from '../config'
import { fetchBooks, fetchCategories } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { BookGrid } from '../components/BookCard'
import { Alert, Empty, Spinner } from '../components/ui'
import { money } from '../lib/format'
import type { Book } from '../types'

function Section({ title, to, books }: { title: string; to: string; books: Book[] }) {
  if (books.length === 0) return null
  return (
    <section className="mt-14">
      <div className="mb-5 flex items-end justify-between">
        <h2 className="font-serif text-2xl">{title}</h2>
        <Link to={to} className="flex items-center gap-1 text-sm text-forest hover:underline">Ver todos <ArrowRight className="size-4" /></Link>
      </div>
      <BookGrid books={books} />
    </section>
  )
}

export default function Home() {
  const { data, loading, error } = useAsync(async () => {
    const [featured, recent, offers, categories] = await Promise.all([
      fetchBooks({ featured: true, limit: 5 }),
      fetchBooks({ limit: 10 }),
      fetchBooks({ offers: true, limit: 5 }),
      fetchCategories(),
    ])
    return { featured: featured.books, recent: recent.books, offers: offers.books, categories }
  }, [])

  return (
    <>
      <section className="relative overflow-hidden rounded-2xl bg-forest px-6 py-14 text-paper sm:px-12">
        <div className="max-w-xl">
          <p className="text-sm uppercase tracking-widest text-paper/60">{STORE.name}</p>
          <h1 className="mt-3 font-serif text-4xl leading-tight sm:text-5xl">{STORE.tagline}</h1>
          <p className="mt-4 text-paper/80">Encontre seu próximo livro, compre online e receba em casa ou retire na loja.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/catalogo" className="btn bg-paper text-forest hover:bg-white">Explorar catálogo</Link>
            <Link to="/catalogo?ofertas=1" className="btn border border-paper/30 hover:bg-paper/10">Ver ofertas</Link>
          </div>
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-10 bottom-0 hidden h-full items-end gap-2 pr-16 sm:flex">
          {[180, 230, 200, 260, 210].map((h, i) => (
            <div key={i} style={{ height: h }} className={`w-10 rounded-t-sm ${['bg-clay', 'bg-paper/80', 'bg-[#3b4a6b]', 'bg-paper-dark', 'bg-[#6b4e3b]'][i]}`} />
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Truck, t: 'Entrega na cidade', d: STORE.freeShippingFrom ? `Frete grátis acima de ${money(STORE.freeShippingFrom)}` : `Frete fixo de ${money(STORE.shippingFee)}` },
          { icon: Store, t: 'Retire na loja', d: 'Sem custo, assim que o pedido estiver pronto' },
          { icon: MessageCircle, t: 'Atendimento humano', d: 'Dúvidas e encomendas pelo WhatsApp' },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="card flex items-start gap-3 p-4">
            <Icon className="mt-0.5 size-5 text-forest" />
            <div><p className="text-sm font-semibold">{t}</p><p className="text-xs text-ink/60">{d}</p></div>
          </div>
        ))}
      </section>

      {loading && <Spinner />}
      {error && <div className="mt-8"><Alert>{error}</Alert></div>}
      {data && (
        <>
          {data.categories.length > 0 && (
            <div className="mt-10 flex flex-wrap gap-2">
              {data.categories.map(c => (
                <Link key={c.id} to={`/catalogo?categoria=${c.slug}`}
                  className="rounded-full border border-ink/15 bg-white px-3.5 py-1.5 text-sm hover:border-forest hover:text-forest">{c.name}</Link>
              ))}
            </div>
          )}
          <Section title="Destaques" to="/catalogo" books={data.featured} />
          <Section title="Ofertas" to="/catalogo?ofertas=1" books={data.offers} />
          <Section title="Chegaram agora" to="/catalogo" books={data.recent} />
          {data.recent.length === 0 && (
            <Empty title="O catálogo ainda está vazio">Cadastre os primeiros livros pelo painel administrativo.</Empty>
          )}
        </>
      )}
    </>
  )
}
