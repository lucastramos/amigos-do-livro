import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAsync } from '../../lib/useAsync'
import { money } from '../../lib/format'
import { BOOK_SELECT } from '../../lib/api'
import { BookCover } from '../../components/BookCover'
import { Alert, Empty, Spinner } from '../../components/ui'
import type { Book } from '../../types'

export default function AdminBooks() {
  const [q, setQ] = useState('')
  const { data, loading, error } = useAsync(async () => {
    const { data, error } = await supabase.from('books').select(BOOK_SELECT).order('created_at', { ascending: false })
    if (error) throw error
    return data as Book[]
  }, [])

  const list = useMemo(() => {
    const t = q.toLowerCase().trim()
    if (!data || !t) return data ?? []
    return data.filter(b => [b.title, b.author, b.publisher, b.isbn].some(v => v?.toLowerCase().includes(t)))
  }, [data, q])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
          <input className="input pl-9" placeholder="Filtrar por título, autor, editora ou ISBN" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <Link to="/admin/livros/novo" className="btn-primary"><Plus className="size-4" /> Novo livro</Link>
      </div>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data && list.length === 0 && <Empty title={data.length ? 'Nada encontrado' : 'Nenhum livro cadastrado'} />}
      {list.length > 0 && (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
              <tr><th className="p-3">Livro</th><th className="p-3">Categoria</th><th className="p-3 text-right">Preço</th><th className="p-3 text-right">Estoque</th><th className="p-3">Situação</th></tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {list.map(b => (
                <tr key={b.id} className="hover:bg-paper/60">
                  <td className="p-3">
                    <Link to={`/admin/livros/${b.id}`} className="flex items-center gap-3">
                      <div className="w-9 shrink-0"><BookCover book={b} className="text-[0px]" /></div>
                      <span><span className="font-medium hover:text-forest">{b.title}</span><span className="block text-xs text-ink/50">{b.author}</span></span>
                    </Link>
                  </td>
                  <td className="p-3 text-ink/70">{b.categories?.name ?? '—'}</td>
                  <td className="p-3 text-right whitespace-nowrap">
                    {b.promo_price != null && <span className="mr-1 text-xs text-ink/40 line-through">{money(b.price)}</span>}
                    {money(b.promo_price ?? b.price)}
                  </td>
                  <td className={`p-3 text-right ${b.stock === 0 ? 'font-semibold text-clay' : ''}`}>{b.stock}</td>
                  <td className="p-3">
                    <span className="flex flex-wrap gap-1">
                      {!b.active && <span className="rounded bg-ink/10 px-1.5 py-0.5 text-xs">Oculto</span>}
                      {b.featured && <span className="rounded bg-forest/10 px-1.5 py-0.5 text-xs text-forest">Destaque</span>}
                      {b.active && !b.featured && <span className="text-xs text-ink/50">Publicado</span>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
