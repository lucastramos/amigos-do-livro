import { useSearchParams } from 'react-router-dom'
import { fetchBooks, fetchCategories, type BookQuery } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { BookGrid } from '../components/BookCard'
import { Alert, Empty, PageTitle, Spinner } from '../components/ui'

const PAGE_SIZE = 20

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
          <ul className="flex flex-wrap gap-1.5 md:flex-col md:gap-0.5">
            <li><button onClick={() => set('categoria', null)}
              className={`rounded px-2 py-1 text-left text-sm ${!categoria ? 'bg-forest text-paper' : 'hover:bg-ink/5'}`}>Todas</button></li>
            {cats.data?.map(c => (
              <li key={c.id}><button onClick={() => set('categoria', c.slug)}
                className={`rounded px-2 py-1 text-left text-sm ${categoria === c.slug ? 'bg-forest text-paper' : 'hover:bg-ink/5'}`}>{c.name}</button></li>
            ))}
          </ul>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={ofertas} onChange={e => set('ofertas', e.target.checked ? '1' : null)} className="accent-forest" />
          Só ofertas
        </label>
      </aside>

      <div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <PageTitle sub={books.data ? `${books.data.total} ${books.data.total === 1 ? 'livro' : 'livros'}` : undefined}>{title}</PageTitle>
          <select value={sort} onChange={e => set('ordem', e.target.value)} className="input mb-6 w-auto">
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
