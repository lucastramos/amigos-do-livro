import { Link } from 'react-router-dom'
import { ArrowRight, Store, Truck, MessageCircle } from 'lucide-react'
import { STORE } from '../config'
import { fetchBooks, fetchCategories, fetchSchools } from '../lib/api'
import { SchoolCard } from './Schools'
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

function SchoolsSection() {
  const { data } = useAsync(fetchSchools, [])
  if (!data?.length) return null
  return (
    <section className="mt-14">
      <div className="mb-5 flex items-end justify-between">
        <div>
          <h2 className="font-serif text-2xl">Listas escolares</h2>
          <p className="text-sm text-ink/60">Escolha o colégio e a série e compre a lista inteira de uma vez.</p>
        </div>
        <Link to="/escolas" className="flex shrink-0 items-center gap-1 text-sm text-forest hover:underline">Ver todos <ArrowRight className="size-4" /></Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.slice(0, 6).map(s => <SchoolCard key={s.id} school={s} />)}
      </div>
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
      <section className="relative overflow-hidden rounded-2xl border border-ink/10 bg-white px-6 py-10 sm:px-12 sm:py-14">
        <div aria-hidden className="absolute inset-x-0 top-0 flex h-1.5">
          <span className="flex-1 bg-forest" /><span className="flex-1 bg-sun" /><span className="flex-1 bg-ink" />
        </div>
        <div className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-forest">Distribuidora de livros</p>
            <h1 className="mt-3 font-serif text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
              Livros e papelaria para <span className="text-forest">todas as estantes</span>
            </h1>
            <p className="mt-4 text-ink/70">Encontre seu próximo livro, compre online e receba em casa ou retire na loja.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/catalogo" className="btn-sun px-5">Explorar catálogo</Link>
              <Link to="/catalogo?ofertas=1" className="btn-outline px-5">Ver ofertas</Link>
            </div>
          </div>
          <img src="/brand/icone-transparente.svg" alt="" aria-hidden className="hidden w-56 md:block lg:w-64" />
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

      <SchoolsSection />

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
