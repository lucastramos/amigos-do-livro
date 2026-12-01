import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Check, ShoppingBag } from 'lucide-react'
import { fetchSchool, fetchSchools, groupByGrade } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { finalPrice, money } from '../lib/format'
import { useCart } from '../context/CartContext'
import { BookCover } from '../components/BookCover'
import { SchoolLogo } from '../components/SchoolLogo'
import { Alert, Empty, PageTitle, Spinner } from '../components/ui'
import type { School, SchoolBook } from '../types'

export function SchoolCard({ school }: { school: School }) {
  return (
    <Link to={`/escolas/${school.slug}`} className="card group flex flex-col overflow-hidden transition hover:-translate-y-1 hover:shadow-md">
      <SchoolLogo school={school} className="aspect-[3/2] w-full rounded-none border-b border-ink/10" />
      <div className="flex items-center justify-between gap-2 p-4">
        <div>
          <p className="font-serif text-lg font-bold leading-tight group-hover:text-forest">{school.name}</p>
          {school.description && <p className="mt-0.5 text-xs text-ink/60 line-clamp-2">{school.description}</p>}
        </div>
        <ArrowRight className="size-4 shrink-0 text-ink/40 group-hover:text-forest" />
      </div>
    </Link>
  )
}

export function SchoolsList() {
  const { data, loading, error } = useAsync(fetchSchools, [])
  return (
    <>
      <PageTitle sub="Escolha o colégio e a série para ver a lista de livros e comprar tudo de uma vez.">Listas escolares</PageTitle>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data && data.length === 0 && <Empty title="Nenhum colégio cadastrado ainda" />}
      {data && data.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.map(s => <SchoolCard key={s.id} school={s} />)}
        </div>
      )}
    </>
  )
}

const available = (i: SchoolBook) => Boolean(i.books && i.books.stock > 0)

export function SchoolPage() {
  const { slug = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const { add } = useCart()
  const { data: school, loading, error } = useAsync(() => fetchSchool({ slug }), [slug])

  const groups = useMemo(
    () => (school ? groupByGrade(school, school.school_books.filter(i => i.books)) : []),
    [school],
  )
  const grade = params.get('serie') ?? groups.find(g => g.items.length)?.grade ?? groups[0]?.grade
  const items = groups.find(g => g.grade === grade)?.items ?? []

  // por padrão, todos os livros disponíveis da série vêm marcados
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set())
  const [added, setAdded] = useState<number | null>(null)
  useEffect(() => { setUnchecked(new Set()); setAdded(null) }, [grade, slug])

  const selected = items.filter(i => available(i) && !unchecked.has(i.id))
  const total = selected.reduce((s, i) => s + finalPrice(i.books!) * i.quantity, 0)

  function toggle(id: string) {
    setUnchecked(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function addAll() {
    selected.forEach(i => add(i.books!, i.quantity))
    setAdded(selected.length)
  }

  if (loading) return <Spinner />
  if (error) return <Alert>{error}</Alert>
  if (!school) return <Empty title="Colégio não encontrado"><Link to="/escolas" className="text-forest underline">Ver todos os colégios</Link></Empty>

  return (
    <>
      <Link to="/escolas" className="mb-5 inline-flex items-center gap-1 text-sm text-ink/60 hover:text-ink"><ArrowLeft className="size-4" /> Todos os colégios</Link>

      <div className="card flex flex-col items-center gap-5 p-5 sm:flex-row">
        <SchoolLogo school={school} className="h-28 w-44 shrink-0 border border-ink/10" />
        <div className="text-center sm:text-left">
          <p className="text-xs uppercase tracking-widest text-ink/50">Lista de livros</p>
          <h1 className="font-serif text-3xl font-extrabold">{school.name}</h1>
          {school.description && <p className="mt-1 text-sm text-ink/60">{school.description}</p>}
        </div>
      </div>

      {groups.length === 0 ? (
        <Empty title="A lista deste colégio ainda não foi publicada">Fale com a gente pelo WhatsApp que separamos os livros para você.</Empty>
      ) : (
        <>
          <p className="mb-2 mt-8 text-sm font-medium text-ink/70">Escolha a série</p>
          <div className="flex flex-wrap gap-2">
            {groups.map(g => (
              <button key={g.grade} onClick={() => setParams({ serie: g.grade }, { replace: true })}
                className={`rounded-full border px-3.5 py-1.5 text-sm transition ${g.grade === grade
                  ? 'border-forest bg-forest text-paper'
                  : 'border-ink/15 bg-white hover:border-forest hover:text-forest'}`}>
                {g.grade}
                <span className={`ml-1.5 text-xs ${g.grade === grade ? 'text-paper/70' : 'text-ink/40'}`}>{g.items.length}</span>
              </button>
            ))}
          </div>

          {items.length === 0 ? (
            <Empty title="A lista desta série ainda não foi publicada" />
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_300px]">
              <ul className="card divide-y divide-ink/10">
                {items.map(i => {
                  const b = i.books!
                  const ok = available(i)
                  const checked = ok && !unchecked.has(i.id)
                  return (
                    <li key={i.id} className={`flex items-center gap-4 p-4 ${ok ? '' : 'opacity-60'}`}>
                      <input type="checkbox" className="size-4 accent-forest" checked={checked} disabled={!ok}
                        onChange={() => toggle(i.id)} aria-label={`Incluir ${b.title}`} />
                      <Link to={`/livro/${b.id}`} className="w-12 shrink-0"><BookCover book={b} className="text-[0px]" /></Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/livro/${b.id}`} className="font-serif font-semibold leading-snug hover:text-forest">{b.title}</Link>
                        <p className="text-xs text-ink/60">{b.author}{b.publisher ? ` · ${b.publisher}` : ''}</p>
                        {!ok && <p className="mt-1 text-xs font-semibold text-clay">Esgotado no momento</p>}
                      </div>
                      <div className="text-right text-sm">
                        {i.quantity > 1 && <p className="text-xs text-ink/50">{i.quantity} × {money(finalPrice(b))}</p>}
                        <p className="font-semibold">{money(finalPrice(b) * i.quantity)}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-24">
                <div>
                  <p className="text-sm text-ink/60">{school.name} · {grade}</p>
                  <p className="text-sm text-ink/60">{selected.length} de {items.length} livros selecionados</p>
                </div>
                <div className="flex items-end justify-between border-t border-ink/10 pt-4">
                  <span className="text-sm">Total</span>
                  <span className="font-serif text-2xl font-extrabold text-forest">{money(total)}</span>
                </div>
                <button onClick={addAll} disabled={selected.length === 0} className="btn-primary w-full">
                  <ShoppingBag className="size-4" /> Adicionar lista ao carrinho
                </button>
                {added != null && (
                  <Alert tone="success">
                    <span className="flex items-center gap-1.5"><Check className="size-4" /> {added} {added === 1 ? 'livro adicionado' : 'livros adicionados'}.</span>
                    <Link to="/carrinho" className="mt-1 block font-semibold underline">Ir para o carrinho</Link>
                  </Alert>
                )}
                <p className="text-xs text-ink/50">Desmarque os livros que você já tem. Os preços são confirmados no fechamento do pedido.</p>
              </aside>
            </div>
          )}
        </>
      )}
    </>
  )
}
