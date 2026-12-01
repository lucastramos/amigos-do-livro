import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowUp, ExternalLink, ImagePlus, Plus, Search, Trash2, X } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { BOOK_SELECT, groupByGrade } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { errMsg, finalPrice, money, slugify } from '../../lib/format'
import { BookCover } from '../../components/BookCover'
import { SchoolLogo } from '../../components/SchoolLogo'
import { Alert, Spinner } from '../../components/ui'
import type { Book, School, SchoolBook } from '../../types'

type Form = { name: string; logo_url: string; description: string; grades: string[]; sort_order: string; active: boolean }
const EMPTY: Form = { name: '', logo_url: '', description: '', grades: [], sort_order: '0', active: true }

export default function SchoolForm() {
  const { id } = useParams()
  const isNew = !id || id === 'novo'
  const nav = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [newGrade, setNewGrade] = useState('')
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const existing = useAsync(async () => {
    if (isNew) return null
    const { data, error } = await supabase.from('schools').select('*').eq('id', id).maybeSingle()
    if (error) throw error
    return data as School | null
  }, [id])

  const list = useAsync(async () => {
    if (isNew) return [] as SchoolBook[]
    const { data, error } = await supabase.from('school_books').select(`*, books(${BOOK_SELECT})`).eq('school_id', id)
    if (error) throw error
    return data as SchoolBook[]
  }, [id])

  useEffect(() => {
    const s = existing.data
    if (!s) return
    setForm({
      name: s.name, logo_url: s.logo_url ?? '', description: s.description ?? '',
      grades: s.grades ?? [], sort_order: String(s.sort_order), active: s.active,
    })
  }, [existing.data])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setSaved(false); setForm(f => ({ ...f, [k]: v })) }

  async function upload(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) return setError('Envie uma imagem JPG, PNG ou WebP.')
    if (file.size > 3 * 1024 * 1024) return setError('Imagem muito grande (máx. 3 MB).')
    setUploading(true); setError(null)
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'png'
      const path = `escolas/${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from('covers').upload(path, file, { contentType: file.type })
      if (error) throw error
      set('logo_url', supabase.storage.from('covers').getPublicUrl(path).data.publicUrl)
    } catch (e) { setError(errMsg(e)) } finally { setUploading(false) }
  }

  function addGrade() {
    const g = newGrade.trim()
    if (!g) return
    if (form.grades.some(x => x.toLowerCase() === g.toLowerCase())) return setError(`A série "${g}" já existe.`)
    setError(null)
    set('grades', [...form.grades, g])
    setNewGrade('')
  }

  function removeGrade(g: string) {
    const n = list.data?.filter(i => i.grade === g).length ?? 0
    if (n > 0 && !confirm(`A série "${g}" tem ${n} livro(s) na lista. Eles serão removidos da lista ao salvar. Continuar?`)) return
    set('grades', form.grades.filter(x => x !== g))
  }

  function moveUp(i: number) {
    if (i === 0) return
    const g = [...form.grades];
    [g[i - 1], g[i]] = [g[i], g[i - 1]]
    set('grades', g)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const payload = {
      name: form.name.trim(), slug: slugify(form.name), logo_url: form.logo_url.trim() || null,
      description: form.description.trim() || null, grades: form.grades,
      sort_order: Math.floor(Number(form.sort_order) || 0), active: form.active,
    }
    setBusy(true)
    try {
      if (isNew) {
        const { data, error } = await supabase.from('schools').insert(payload).select('id').single()
        if (error) throw error
        nav(`/admin/escolas/${data.id}`, { replace: true })
        return
      }
      const { error } = await supabase.from('schools').update(payload).eq('id', id)
      if (error) throw error
      const removed = (existing.data?.grades ?? []).filter(g => !form.grades.includes(g))
      if (removed.length) {
        const { error } = await supabase.from('school_books').delete().eq('school_id', id).in('grade', removed)
        if (error) throw error
        list.reload()
      }
      existing.reload()
      setSaved(true)
    } catch (e) {
      const m = errMsg(e)
      setError(m.includes('schools_slug_key') ? 'Já existe um colégio com esse nome.' : m)
    } finally { setBusy(false) }
  }

  async function remove() {
    if (!confirm(`Excluir o colégio "${form.name}" e toda a lista de livros dele? Os livros continuam no catálogo.`)) return
    const { error } = await supabase.from('schools').delete().eq('id', id)
    if (error) setError(errMsg(error)); else nav('/admin/escolas')
  }

  if (existing.loading) return <Spinner />
  if (existing.error) return <Alert>{existing.error}</Alert>
  if (!isNew && !existing.data) return <Alert>Colégio não encontrado.</Alert>

  return (
    <div className="space-y-10">
      <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <div className="space-y-3">
          <SchoolLogo school={{ name: form.name, logo_url: form.logo_url || null }} className="aspect-[3/2] w-full border border-ink/10" />
          <label className="btn-outline w-full cursor-pointer">
            <ImagePlus className="size-4" /> {uploading ? 'Enviando…' : form.logo_url ? 'Trocar logo' : 'Enviar logo'}
            <input type="file" accept="image/*" className="hidden" disabled={uploading}
              onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
          </label>
          {form.logo_url && <button type="button" onClick={() => set('logo_url', '')} className="w-full text-xs text-ink/50 hover:text-clay">Remover logo</button>}
        </div>

        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
            <label className="block"><span className="label">Nome do colégio *</span><input required className="input" value={form.name} onChange={e => set('name', e.target.value)} /></label>
            <label className="block"><span className="label">Ordem</span><input type="number" className="input" value={form.sort_order} onChange={e => set('sort_order', e.target.value)} /></label>
          </div>
          <label className="block"><span className="label">Descrição curta</span><input className="input" placeholder="Ex.: Do 6º ano ao preparatório ENEM" value={form.description} onChange={e => set('description', e.target.value)} /></label>

          <div>
            <label className="label">Séries</label>
            <p className="mb-2 text-xs text-ink/50">Aparecem no site nesta ordem. Use a seta para subir uma série.</p>
            <div className="flex flex-wrap gap-2">
              {form.grades.map((g, i) => (
                <span key={g} className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white py-1 pl-3 pr-1 text-sm">
                  {g}
                  {i > 0 && <button type="button" onClick={() => moveUp(i)} className="rounded-full p-1 text-ink/40 hover:bg-ink/5 hover:text-ink" aria-label={`Subir ${g}`}><ArrowUp className="size-3.5" /></button>}
                  <button type="button" onClick={() => removeGrade(g)} className="rounded-full p-1 text-ink/40 hover:bg-ink/5 hover:text-clay" aria-label={`Remover ${g}`}><X className="size-3.5" /></button>
                </span>
              ))}
              {form.grades.length === 0 && <span className="text-sm text-ink/50">Nenhuma série ainda.</span>}
            </div>
            <div className="mt-3 flex max-w-sm gap-2">
              <input className="input" placeholder="Ex.: 6º ano" value={newGrade} onChange={e => setNewGrade(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addGrade() } }} />
              <button type="button" onClick={addGrade} className="btn-outline shrink-0"><Plus className="size-4" /> Série</button>
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-forest" checked={form.active} onChange={e => set('active', e.target.checked)} /> Visível na loja</label>

          {error && <Alert>{error}</Alert>}
          {saved && <Alert tone="success">Alterações salvas.</Alert>}
          <div className="flex flex-wrap gap-3">
            <button disabled={busy || uploading} className="btn-primary">{busy ? 'Salvando…' : isNew ? 'Cadastrar colégio' : 'Salvar alterações'}</button>
            <Link to="/admin/escolas" className="btn-outline">Voltar</Link>
            {!isNew && existing.data?.active && (
              <a href={`/escolas/${existing.data.slug}`} target="_blank" rel="noreferrer" className="btn-outline"><ExternalLink className="size-4" /> Ver no site</a>
            )}
            {!isNew && <button type="button" onClick={remove} className="btn-outline ml-auto text-clay"><Trash2 className="size-4" /> Excluir</button>}
          </div>
        </div>
      </form>

      {!isNew && existing.data && (
        <BookList schoolId={existing.data.id} grades={existing.data.grades} list={list.data ?? []} loading={list.loading} error={list.error} reload={list.reload} />
      )}
    </div>
  )
}

function BookList({ schoolId, grades, list, loading, error, reload }: {
  schoolId: string; grades: string[]; list: SchoolBook[]; loading: boolean; error: string | null; reload: () => void
}) {
  const groups = useMemo(() => groupByGrade({ grades }, list), [grades, list])
  const [grade, setGrade] = useState<string | undefined>(grades[0])
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { if (!grade || !groups.some(g => g.grade === grade)) setGrade(groups[0]?.grade) }, [groups, grade])

  const books = useAsync(async () => {
    const { data, error } = await supabase.from('books').select('id, title, author, publisher, isbn, cover_url, price, promo_price, stock, active').order('title')
    if (error) throw error
    return data as Book[]
  }, [])

  const items = groups.find(g => g.grade === grade)?.items ?? []
  const inGrade = new Set(items.map(i => i.book_id))
  const results = useMemo(() => {
    const t = q.toLowerCase().trim()
    if (!t || !books.data) return []
    return books.data
      .filter(b => !inGrade.has(b.id) && [b.title, b.author, b.publisher, b.isbn].some(v => v?.toLowerCase().includes(t)))
      .slice(0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, books.data, items])

  async function run(p: PromiseLike<{ error: unknown }>) {
    setMsg(null)
    const { error } = await p
    if (error) { setMsg(errMsg(error)); return }
    reload()
  }

  const addBook = (b: Book) => { setQ(''); run(supabase.from('school_books').insert({ school_id: schoolId, book_id: b.id, grade, quantity: 1 })) }
  const setQty = (i: SchoolBook, qty: number) => { if (qty >= 1 && qty !== i.quantity) run(supabase.from('school_books').update({ quantity: qty }).eq('id', i.id)) }
  const removeItem = (i: SchoolBook) => run(supabase.from('school_books').delete().eq('id', i.id))

  const total = items.reduce((s, i) => s + (i.books ? finalPrice(i.books) * i.quantity : 0), 0)

  return (
    <section className="space-y-4 border-t border-ink/10 pt-8">
      <div>
        <h2 className="font-serif text-2xl font-extrabold">Lista de livros</h2>
        <p className="text-sm text-ink/60">Escolha a série e adicione os livros do catálogo que fazem parte da lista.</p>
      </div>

      {groups.length === 0 ? (
        <Alert tone="info">Cadastre as séries acima e salve para começar a montar a lista.</Alert>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {groups.map(g => (
              <button key={g.grade} onClick={() => setGrade(g.grade)}
                className={`rounded-full border px-3.5 py-1.5 text-sm ${g.grade === grade ? 'border-forest bg-forest text-paper' : 'border-ink/15 bg-white hover:border-forest'}`}>
                {g.grade} <span className="ml-1 text-xs opacity-60">{g.items.length}</span>
              </button>
            ))}
          </div>

          <div className="relative max-w-xl">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
            <input className="input pl-9" placeholder={`Adicionar livro ao ${grade ?? ''}: busque por título, autor ou ISBN`} value={q} onChange={e => setQ(e.target.value)} />
            {q.trim() && (
              <ul className="card absolute inset-x-0 top-full z-10 mt-1 max-h-80 divide-y divide-ink/10 overflow-y-auto shadow-lg">
                {books.loading && <li className="p-3 text-sm text-ink/50">Carregando livros…</li>}
                {!books.loading && results.length === 0 && (
                  <li className="p-3 text-sm text-ink/50">Nenhum livro encontrado. <Link to="/admin/livros/novo" className="text-forest underline">Cadastrar livro</Link></li>
                )}
                {results.map(b => (
                  <li key={b.id}>
                    <button onClick={() => addBook(b)} className="flex w-full items-center gap-3 p-2.5 text-left hover:bg-paper/70">
                      <div className="w-8 shrink-0"><BookCover book={b} compact /></div>
                      <span className="min-w-0 flex-1 text-sm">
                        <span className="block truncate font-medium">{b.title}</span>
                        <span className="block truncate text-xs text-ink/50">{b.author}{!b.active && ' · oculto na loja'}</span>
                      </span>
                      <span className="text-sm">{money(finalPrice(b))}</span>
                      <Plus className="size-4 text-forest" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {msg && <Alert>{msg.includes('school_books_school_id_book_id_grade_key') ? 'Esse livro já está na lista desta série.' : msg}</Alert>}
          {error && <Alert>{error}</Alert>}
          {loading ? <Spinner /> : items.length === 0 ? (
            <p className="text-sm text-ink/50">Nenhum livro nesta série ainda.</p>
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-ink/10 text-left text-xs uppercase tracking-wider text-ink/50">
                  <tr><th className="p-3">Livro</th><th className="p-3 text-right">Preço</th><th className="p-3 text-right">Estoque</th><th className="p-3 text-center">Qtd.</th><th className="p-3" /></tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {items.map(i => (
                    <tr key={i.id}>
                      <td className="p-3">
                        {i.books ? (
                          <Link to={`/admin/livros/${i.book_id}`} className="flex items-center gap-3">
                            <div className="w-8 shrink-0"><BookCover book={i.books} compact /></div>
                            <span><span className="font-medium hover:text-forest">{i.books.title}</span><span className="block text-xs text-ink/50">{i.books.author}</span></span>
                          </Link>
                        ) : <span className="text-ink/50">Livro removido</span>}
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">{i.books ? money(finalPrice(i.books)) : '—'}</td>
                      <td className={`p-3 text-right ${i.books?.stock === 0 ? 'font-semibold text-clay' : ''}`}>{i.books?.stock ?? '—'}</td>
                      <td className="p-3 text-center">
                        <input type="number" min={1} defaultValue={i.quantity} className="input w-16 px-2 py-1 text-center"
                          onBlur={e => setQty(i, Math.floor(Number(e.target.value)))} aria-label="Quantidade" />
                      </td>
                      <td className="p-3 text-right">
                        <button onClick={() => removeItem(i)} className="p-2 text-ink/50 hover:text-clay" aria-label="Tirar da lista"><Trash2 className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-ink/10">
                  <tr><td className="p-3 text-ink/60">{items.length} livros</td><td colSpan={4} className="p-3 font-semibold">Total da lista: {money(total)}</td></tr>
                </tfoot>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}
