import { useSearchParams } from 'react-router-dom'
import { fetchBooks, fetchCategories, type BookQuery } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { BookGrid } from '../components/BookCard'
import { Alert, Empty, PageTitle, Spinner } from '../components/ui'

const PAGE_SIZE = 20
const chip = 'inline-flex min-h-11 w-full items-center whitespace-nowrap rounded-full border px-4 text-left text-sm md:min-h-10 md:rounded-md md:px-3'

export default function Catalog() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const categoria = params.get('categoria') ?? ''
  const ofertas = params.get('ofertas') === '1'
  const sort = (params.get('ordem') ?? 'recentes') as NonNullable<BookQuery['sort']>
  const page = Math.max(1, Number(params.get('pagina') ?? 1))

  const cats = useAsync(fetchCategories, [])
  const category = cats.data?.find(c => c.slug === categoria)

  const books = useAsync(
    async () => {
      if (categoria && !cats.data) return null // aguarda categorias
      if (categoria && !category) return { books: [], total: 0 }
      return fetchBooks({ q, categoryId: category?.id, offers: ofertas, sort, page, pageSize: PAGE_SIZE })
    },
    [q, categoria, category?.id, ofertas, sort, page, cats.loading],
  )

  function set(key: string, value: string | null) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value); else next.delete(key)
    if (key !== 'pagina') next.delete('pagina')
    setParams(next)
  }

  const totalPages = Math.ceil((books.data?.total ?? 0) / PAGE_SIZE)
  const title = q ? `Resultados para “${q}”` : ofertas ? 'Ofertas' : category?.name ?? 'Catálogo'

  return (
    <div className="grid gap-8 md:grid-cols-[200px_1fr]">
      <aside className="space-y-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/50">Categorias</p>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:gap-0.5 md:overflow-visible md:px-0">
            <li className="shrink-0"><button onClick={() => set('categoria', null)} aria-pressed={!categoria}
              className={`${chip} ${!categoria ? 'border-forest bg-forest font-semibold text-white' : 'border-ink/20 bg-white hover:bg-ink/5 md:border-transparent'}`}>Todas</button></li>
            {cats.data?.map(c => (
              <li key={c.id} className="shrink-0"><button onClick={() => set('categoria', c.slug)} aria-pressed={categoria === c.slug}
                className={`${chip} ${categoria === c.slug ? 'border-forest bg-forest font-semibold text-white' : 'border-ink/20 bg-white hover:bg-ink/5 md:border-transparent'}`}>{c.name}</button></li>
            ))}
          </ul>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" checked={ofertas} onChange={e => set('ofertas', e.target.checked ? '1' : null)} className="size-5 accent-forest" />
          Só ofertas
        </label>
      </aside>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <PageTitle sub={books.data ? `${books.data.total} ${books.data.total === 1 ? 'livro' : 'livros'}` : undefined}>{title}</PageTitle>
          <select value={sort} onChange={e => set('ordem', e.target.value)} className="input mb-6 w-auto" aria-label="Ordenar por">
            <option value="recentes">Mais recentes</option>
            <option value="titulo">Título (A–Z)</option>
            <option value="menor_preco">Menor preço</option>
            <option value="maior_preco">Maior preço</option>
          </select>
        </div>
        {q && <button onClick={() => set('q', null)} className="mb-4 text-sm text-forest hover:underline">Limpar busca</button>}

        {(books.loading || (!books.data && !books.error)) && <Spinner />}
        {books.error && <Alert>{books.error}</Alert>}
        {books.data && books.data.books.length === 0 && <Empty title="Nenhum livro encontrado">Tente outra busca ou categoria.</Empty>}
        {books.data && books.data.books.length > 0 && <BookGrid books={books.data.books} />}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button disabled={page <= 1} onClick={() => set('pagina', String(page - 1))} className="btn-outline">Anterior</button>
            <span className="text-sm text-ink/60">Página {page} de {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => set('pagina', String(page + 1))} className="btn-outline">Próxima</button>
          </div>
        )}
      </div>
    </div>
  )
}
