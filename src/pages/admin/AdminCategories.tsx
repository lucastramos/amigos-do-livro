import { useState, type FormEvent } from 'react'
import { Pencil, Trash2, Check, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { fetchCategories } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { errMsg, slugify } from '../../lib/format'
import { Alert, Spinner } from '../../components/ui'

export default function AdminCategories() {
  const { data, loading, error, reload } = useAsync(fetchCategories, [])
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  async function run(p: PromiseLike<{ error: unknown }>) {
    setMsg(null)
    const { error } = await p
    if (error) {
      const m = errMsg(error)
      setMsg(m.includes('categories_slug_key') ? 'Já existe uma categoria com esse nome.' : m)
      return false
    }
    reload(); return true
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    if (await run(supabase.from('categories').insert({ name: name.trim(), slug: slugify(name) }))) setName('')
  }

  async function save() {
    if (!editing) return
    if (await run(supabase.from('categories').update({ name: editing.name.trim(), slug: slugify(editing.name) }).eq('id', editing.id))) setEditing(null)
  }

  async function del(id: string, n: string) {
    if (!confirm(`Excluir a categoria "${n}"? Os livros dela ficam sem categoria.`)) return
    await run(supabase.from('categories').delete().eq('id', id))
  }

  return (
    <div className="max-w-xl space-y-4">
      <form onSubmit={add} className="flex gap-2">
        <input required className="input" placeholder="Nova categoria" value={name} onChange={e => setName(e.target.value)} />
        <button className="btn-primary shrink-0">Adicionar</button>
      </form>
      {msg && <Alert>{msg}</Alert>}
      {loading && <Spinner />}
      {error && <Alert>{error}</Alert>}
      <ul className="card divide-y divide-ink/10">
        {data?.map(c => (
          <li key={c.id} className="flex items-center gap-2 p-3">
            {editing?.id === c.id ? (
              <>
                <input autoFocus className="input" value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} />
                <button onClick={save} className="p-2 text-forest" aria-label="Salvar"><Check className="size-4" /></button>
                <button onClick={() => setEditing(null)} className="p-2 text-ink/50" aria-label="Cancelar"><X className="size-4" /></button>
              </>
            ) : (
              <>
                <span className="flex-1 text-sm">{c.name}</span>
                <button onClick={() => setEditing({ id: c.id, name: c.name })} className="p-2 text-ink/50 hover:text-ink" aria-label="Editar"><Pencil className="size-4" /></button>
                <button onClick={() => del(c.id, c.name)} className="p-2 text-ink/50 hover:text-clay" aria-label="Excluir"><Trash2 className="size-4" /></button>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
