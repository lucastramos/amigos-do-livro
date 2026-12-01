import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, GraduationCap, MessageCircle, Pause, Play, Store, Tag, Truck } from 'lucide-react'
import { STORE } from '../config'
import { fetchBooks, fetchCategories, fetchSchools } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { BookGrid } from '../components/BookCard'
import { SchoolCard } from '../components/SchoolCard'
import { Alert, Empty, Spinner } from '../components/ui'
import { money } from '../lib/format'
import type { Book } from '../types'

const SLIDES = [
  {
    kicker: 'Volta às aulas',
    title: 'A lista do colégio inteira, em poucos cliques',
    text: 'Escolha o colégio e a série, desmarque o que você já tem e pronto.',
    cta: { label: 'Ver listas escolares', to: '/escolas' },
    bg: 'bg-forest', fg: 'text-white', sub: 'text-white/80', btn: 'btn-sun',
  },
  {
    kicker: STORE.name,
    title: 'Livros e papelaria para todas as estantes',
    text: 'Compre online e receba em casa ou retire na loja sem custo.',
    cta: { label: 'Explorar catálogo', to: '/catalogo' },
    bg: 'bg-paper-dark', fg: 'text-ink', sub: 'text-ink/70', btn: 'btn-primary',
  },
  {
    kicker: 'Ofertas',
    title: 'Preços especiais por tempo limitado',
    text: 'Títulos selecionados com desconto enquanto durar o estoque.',
    cta: { label: 'Ver ofertas', to: '/catalogo?ofertas=1' },
    bg: 'bg-sun', fg: 'text-ink', sub: 'text-ink/75', btn: 'btn-dark',
  },
]

/** Banner rotativo com setas, indicadores e pausa (para sozinho se a pessoa preferir menos movimento). */
function Hero() {
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => setI(n => (n + 1) % SLIDES.length), 7000)
    return () => clearInterval(t)
  }, [playing, i])
  const s = SLIDES[i]
  const go = (d: number) => setI(n => (n + d + SLIDES.length) % SLIDES.length)
  const round = 'grid size-11 place-items-center rounded-full border border-ink/30 bg-white text-ink hover:bg-ink/5'

  return (
    <section aria-roledescription="carrossel" aria-label="Destaques da loja">
      <div className={`relative overflow-hidden rounded-2xl ${s.bg} transition-colors`} aria-live={playing ? 'off' : 'polite'}>
        <div className="grid items-center gap-6 px-6 py-10 sm:px-12 sm:py-14 md:grid-cols-[1fr_auto]">
          <div className="max-w-xl">
            <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${s.sub}`}>{s.kicker}</p>
            <h1 className={`mt-3 text-3xl font-semibold leading-tight sm:text-5xl ${s.fg}`}>{s.title}</h1>
            <p className={`mt-4 text-base sm:text-lg ${s.sub}`}>{s.text}</p>
            <Link to={s.cta.to} className={`${s.btn} mt-7`}>{s.cta.label}</Link>
          </div>
          <img src="/brand/icone-transparente.svg" alt="" aria-hidden width={240} height={240} className="hidden w-48 md:block lg:w-60" />
        </div>
      </div>
      <div className="mt-4 flex items-center justify-center gap-3">
        <button onClick={() => go(-1)} className={round} aria-label="Destaque anterior"><ArrowLeft className="size-5" /></button>
        <div className="flex items-center gap-1">
          {SLIDES.map((_, n) => (
            <button key={n} onClick={() => setI(n)} aria-label={`Ir para o destaque ${n + 1}`} aria-current={n === i}
              className="grid h-11 w-8 place-items-center">
              <span className={`h-0.5 w-6 rounded-full ${n === i ? 'bg-ink' : 'bg-ink/25'}`} />
            </button>
          ))}
          <button onClick={() => setPlaying(p => !p)} className="ml-1 grid size-9 place-items-center rounded-md border-2 border-forest text-forest"
            aria-label={playing ? 'Pausar destaques' : 'Continuar destaques'}>
            {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
          </button>
        </div>
        <button onClick={() => go(1)} className={round} aria-label="Próximo destaque"><ArrowRight className="size-5" /></button>
      </div>
    </section>
  )
}

function QuickLinks() {
  const items = [
    { icon: GraduationCap, label: 'Listas escolares', to: '/escolas' },
    { icon: BookOpen, label: 'Catálogo completo', to: '/catalogo' },
    { icon: Tag, label: 'Ofertas da semana', to: '/catalogo?ofertas=1' },
    { icon: MessageCircle, label: 'Encomendas', to: '/contato' },
  ]
  return (
    <nav aria-label="Atalhos" className="mt-10 grid grid-cols-2 gap-y-8 sm:grid-cols-4">
      {items.map(({ icon: Icon, label, to }) => (
        <Link key={label} to={to} className="group flex flex-col items-center gap-2 text-center">
          <Icon className="size-7 text-ink" strokeWidth={1.5} />
          <span className="link-underline text-[15px]">{label}</span>
        </Link>
      ))}
    </nav>
  )
}

function Section({ title, sub, to, children }: { title: string; sub?: string; to: string; children: React.ReactNode }) {
  return (
    <section className="mt-16">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold sm:text-3xl">{title}</h2>
          {sub && <p className="mt-1 text-sm text-ink/70">{sub}</p>}
        </div>
        <Link to={to} className="flex min-h-11 items-center gap-1 text-sm font-semibold text-forest hover:underline">Ver todos <ArrowRight className="size-4" /></Link>
      </div>
      {children}
    </section>
  )
}

function BookSection({ title, to, books }: { title: string; to: string; books: Book[] }) {
  if (books.length === 0) return null
  return <Section title={title} to={to}><BookGrid books={books} /></Section>
}

function SchoolsSection() {
  const { data } = useAsync(fetchSchools, [])
  if (!data?.length) return null
  return (
    <Section title="Listas escolares" sub="Escolha o colégio e a série e compre a lista inteira de uma vez." to="/escolas">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.slice(0, 6).map(s => <SchoolCard key={s.id} school={s} />)}
      </div>
    </Section>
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
      <Hero />
      <QuickLinks />
      <SchoolsSection />

      {loading && <Spinner />}
      {error && <div className="mt-8"><Alert>{error}</Alert></div>}
      {data && (
        <>
          <BookSection title="Destaques" to="/catalogo" books={data.featured} />
          <BookSection title="Ofertas" to="/catalogo?ofertas=1" books={data.offers} />
          <BookSection title="Chegaram agora" to="/catalogo" books={data.recent} />
          {data.categories.length > 0 && (
            <Section title="Navegue por categoria" to="/catalogo">
              <div className="flex flex-wrap gap-2">
                {data.categories.map(c => (
                  <Link key={c.id} to={`/catalogo?categoria=${c.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-white px-4 text-sm hover:border-forest hover:text-forest">{c.name}</Link>
                ))}
              </div>
            </Section>
          )}
          {data.recent.length === 0 && (
            <Empty title="O catálogo ainda está vazio">Cadastre os primeiros livros pelo painel administrativo.</Empty>
          )}
        </>
      )}

      <section className="mt-16 grid gap-4 sm:grid-cols-3">
        {[
          { icon: Truck, t: 'Entrega na cidade', d: STORE.freeShippingFrom ? `Frete grátis acima de ${money(STORE.freeShippingFrom)}` : `Frete fixo de ${money(STORE.shippingFee)}` },
          { icon: Store, t: 'Retire na loja', d: 'Sem custo, assim que o pedido estiver pronto' },
          { icon: MessageCircle, t: 'Atendimento humano', d: 'Dúvidas e encomendas pelo WhatsApp' },
        ].map(({ icon: Icon, t, d }) => (
          <div key={t} className="card flex items-start gap-4 p-5">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-forest/10 text-forest"><Icon className="size-5" /></span>
            <div><p className="font-semibold">{t}</p><p className="text-sm text-ink/70">{d}</p></div>
          </div>
        ))}
      </section>
    </>
  )
}
