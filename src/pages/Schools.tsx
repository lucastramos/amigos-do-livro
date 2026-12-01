import { useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Check, ShoppingCart } from 'lucide-react'
import { fetchSchool, fetchSchools, groupByGrade } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { finalPrice, money } from '../lib/format'
import { useCart } from '../context/CartContext'
import { BookCover } from '../components/BookCover'
import { SchoolCard } from '../components/SchoolCard'
import { SchoolLogo } from '../components/SchoolLogo'
import { Alert, Empty, PageTitle, Spinner } from '../components/ui'
import type { SchoolBook } from '../types'

export function SchoolsList() {
  const { data, loading, error } = useAsync(fetchSchools, [])
  return (
    <>
      <PageTitle sub="Escolha o colégio e a série para ver a lista de livros e comprar tudo de uma vez.">Listas escolares</PageTitle>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data && data.length === 0 && (
        <Empty title="Nenhum colégio cadastrado ainda">
          <Link to="/contato" className="link-underline">Mande a lista pelo WhatsApp que a gente separa</Link>
        </Empty>
      )}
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
    setAdded(null)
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

  const back = <Link to="/escolas" className="mb-5 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-forest hover:underline"><ArrowLeft className="size-4" /> Todos os colégios</Link>

  if (loading) return <Spinner />
  if (error) return <>{back}<Alert>{error}</Alert></>
  if (!school) return <Empty page title="Colégio não encontrado"><Link to="/escolas" className="link-underline">Ver todos os colégios</Link></Empty>

  return (
    <>
      {back}

      <div className="card flex flex-col items-center gap-5 p-4 sm:flex-row sm:p-5">
        <SchoolLogo school={school} className="h-28 w-44 shrink-0 border border-ink/10" />
        <div className="text-center sm:text-left">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">Lista de livros</p>
          <h1 className="text-3xl font-semibold">{school.name}</h1>
          {school.description && <p className="mt-1 text-sm text-ink/70">{school.description}</p>}
        </div>
      </div>

      {groups.length === 0 ? (
        <Empty title="A lista deste colégio ainda não foi publicada">
          <Link to="/contato" className="link-underline">Fale com a gente que separamos os livros para você</Link>
        </Empty>
      ) : (
        <>
          <h2 id="serie-label" className="mb-3 mt-8 text-sm font-semibold text-ink/80">Escolha a série</h2>
          <div role="tablist" aria-labelledby="serie-label" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0">
            {groups.map(g => (
              <button key={g.grade} role="tab" aria-selected={g.grade === grade}
                onClick={() => setParams({ serie: g.grade }, { replace: true })}
                className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm transition ${g.grade === grade
                  ? 'border-forest bg-forest font-semibold text-white'
                  : 'border-ink/20 bg-white hover:border-forest hover:text-forest'}`}>
                {g.grade}
                <span className={`ml-1.5 text-xs ${g.grade === grade ? 'text-white/75' : 'text-ink/50'}`}>{g.items.length}</span>
              </button>
            ))}
          </div>

          {items.length === 0 ? (
            <Empty title="A lista desta série ainda não foi publicada">
              <Link to="/contato" className="link-underline">Fale com a gente pelo WhatsApp</Link>
            </Empty>
          ) : (
            <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
              <ul className="card divide-y divide-ink/10 overflow-hidden">
                {items.map(i => {
                  const b = i.books!
                  const ok = available(i)
                  const checked = ok && !unchecked.has(i.id)
                  return (
                    <li key={i.id} className={`flex items-center gap-3 p-3 sm:gap-4 sm:p-4 ${ok ? '' : 'bg-paper-dark/60'}`}>
                      <label className="grid size-11 shrink-0 cursor-pointer place-items-center">
                        <input type="checkbox" className="size-5 accent-forest" checked={checked} disabled={!ok}
                          onChange={() => toggle(i.id)} aria-label={`Incluir ${b.title}`} />
                      </label>
                      <Link to={`/livro/${b.id}`} className="w-12 shrink-0" tabIndex={-1} aria-hidden><BookCover book={b} compact /></Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/livro/${b.id}`} className="font-semibold leading-snug hover:text-forest hover:underline">{b.title}</Link>
                        <p className="text-xs text-ink/70">{b.author}{b.publisher ? ` · ${b.publisher}` : ''}</p>
                        {!ok && <p className="mt-1 text-xs font-semibold text-clay">Esgotado no momento</p>}
                      </div>
                      <div className="text-right text-sm">
                        {i.quantity > 1 && <p className="text-xs text-ink/60">{i.quantity} × {money(finalPrice(b))}</p>}
                        <p className={`font-semibold ${ok ? '' : 'text-ink/50'}`}>{money(finalPrice(b) * i.quantity)}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>

              <aside className="card h-fit space-y-4 p-5 lg:sticky lg:top-28">
                <div className="text-sm text-ink/70">
                  <p className="font-semibold text-ink">{school.name} · {grade}</p>
                  <p>{selected.length} de {items.length} livros selecionados</p>
                </div>
                <div className="flex items-end justify-between border-t border-ink/10 pt-4">
                  <span className="text-sm">Total</span>
                  <span className="text-2xl font-semibold text-forest">{money(total)}</span>
                </div>
                <button onClick={addAll} disabled={selected.length === 0} className="btn-primary w-full">
                  <ShoppingCart className="size-4" /> Adicionar lista ao carrinho
                </button>
                {added != null && (
                  <Alert tone="success">
                    <span className="flex items-center gap-1.5"><Check className="size-4" /> {added} {added === 1 ? 'livro adicionado' : 'livros adicionados'}.</span>
                    <Link to="/carrinho" className="mt-1 inline-flex min-h-11 items-center font-semibold underline">Ir para o carrinho</Link>
                  </Alert>
                )}
                <p className="text-xs text-ink/60">Desmarque os livros que você já tem. Preços e estoque são confirmados no fechamento do pedido.</p>
              </aside>
            </div>
          )}
        </>
      )}
    </>
  )
}
