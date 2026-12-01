import { Link } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAsync } from '../../lib/useAsync'
import { SchoolLogo } from '../../components/SchoolLogo'
import { Alert, Empty, Spinner } from '../../components/ui'
import type { School } from '../../types'

type Row = School & { school_books: { count: number }[] }

export default function AdminSchools() {
  const { data, loading, error } = useAsync(async () => {
    const { data, error } = await supabase.from('schools').select('*, school_books(count)').order('sort_order').order('name')
    if (error) throw error
    return data as Row[]
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink/60">Cada colégio tem sua lista de livros, separada por série.</p>
        <Link to="/admin/escolas/novo" className="btn-primary"><Plus className="size-4" /> Novo colégio</Link>
      </div>
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      {data && data.length === 0 && <Empty title="Nenhum colégio cadastrado" />}
      {data && data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map(s => (
            <li key={s.id}>
              <Link to={`/admin/escolas/${s.id}`} className="card flex items-center gap-4 p-3 hover:border-forest">
                <SchoolLogo school={s} className="h-16 w-24 shrink-0 border border-ink/10" />
                <div className="min-w-0">
                  <p className="font-medium leading-tight">{s.name}</p>
                  <p className="text-xs text-ink/50">
                    {s.grades.length} {s.grades.length === 1 ? 'série' : 'séries'} · {s.school_books[0]?.count ?? 0} livros na lista
                  </p>
                  {!s.active && <span className="mt-1 inline-block rounded bg-ink/10 px-1.5 py-0.5 text-xs">Oculto</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
