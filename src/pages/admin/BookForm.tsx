import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { fetchCategories } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { errMsg } from '../../lib/format'
import { BookCover } from '../../components/BookCover'
import { Alert, Spinner } from '../../components/ui'
import type { Book } from '../../types'

type Form = {
  title: string; author: string; publisher: string; isbn: string; year: string; pages: string
  description: string; price: string; promo_price: string; stock: string; category_id: string
  cover_url: string; featured: boolean; active: boolean
}

const EMPTY: Form = {
  title: '', author: '', publisher: '', isbn: '', year: '', pages: '', description: '',
  price: '', promo_price: '', stock: '0', category_id: '', cover_url: '', featured: false, active: true,
}

const num = (s: string) => (s.trim() === '' ? null : Number(s.replace(',', '.')))

export default function BookForm() {
  const { id } = useParams()
  const isNew = !id || id === 'novo'
  const nav = useNavigate()
  const [form, setForm] = useState<Form>(EMPTY)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cats = useAsync(fetchCategories, [])

  const existing = useAsync(async () => {
    if (isNew) return null
    const { data, error } = await supabase.from('books').select('*').eq('id', id).maybeSingle()
    if (error) throw error
    return data as Book | null
  }, [id])

  useEffect(() => {
    const b = existing.data
    if (!b) return
    setForm({
      title: b.title, author: b.author, publisher: b.publisher ?? '', isbn: b.isbn ?? '',
      year: b.year?.toString() ?? '', pages: b.pages?.toString() ?? '', description: b.description ?? '',
      price: String(b.price), promo_price: b.promo_price?.toString() ?? '', stock: String(b.stock),
      category_id: b.category_id ?? '', cover_url: b.cover_url ?? '', featured: b.featured, active: b.active,
    })
  }, [existing.data])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm(f => ({ ...f, [k]: v }))
  const bind = (k: keyof Form) => ({
    value: form[k] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value as never),
  })

  async function upload(file: File) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) return setError('Envie uma imagem JPG, PNG ou WebP.')
    if (file.size > 3 * 1024 * 1024) return setError('Imagem muito grande (máx. 3 MB).')
    setUploading(true); setError(null)
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg'
      const path = `${crypto.randomUUID()}.${ext}`
      const { error } = await supabase.storage.from('covers').upload(path, file, { contentType: file.type })
      if (error) throw error
      set('cover_url', supabase.storage.from('covers').getPublicUrl(path).data.publicUrl)
    } catch (e) { setError(errMsg(e)) } finally { setUploading(false) }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const price = num(form.price)
    const promo = num(form.promo_price)
    if (price == null || isNaN(price)) return setError('Informe um preço válido.')
    if (promo != null && (isNaN(promo) || promo >= price)) return setError('O preço promocional precisa ser menor que o preço normal.')

    const payload = {
      title: form.title.trim(), author: form.author.trim(),
      publisher: form.publisher.trim() || null, isbn: form.isbn.replace(/[^0-9Xx]/g, '') || null,
      year: num(form.year), pages: num(form.pages), description: form.description.trim() || null,
      price, promo_price: promo, stock: Math.max(0, Math.floor(num(form.stock) ?? 0)),
      category_id: form.category_id || null, cover_url: form.cover_url || null,
      featured: form.featured, active: form.active,
    }
    setBusy(true)
    try {
      const { error } = isNew
        ? await supabase.from('books').insert(payload)
        : await supabase.from('books').update(payload).eq('id', id)
      if (error) throw error
      nav('/admin/livros')
    } catch (e) {
      const m = errMsg(e)
      setError(m.includes('books_isbn_key') ? 'Já existe um livro com esse ISBN.' : m)
    } finally { setBusy(false) }
  }

  async function remove() {
    if (!confirm('Excluir este livro? Pedidos antigos continuam com o registro do título. Se preferir, apenas desmarque "Visível na loja".')) return
    const { error } = await supabase.from('books').delete().eq('id', id)
    if (error) setError(errMsg(error)); else nav('/admin/livros')
  }

  if (existing.loading) return <Spinner />
  if (existing.error) return <Alert>{existing.error}</Alert>
  if (!isNew && !existing.data) return <Alert>Livro não encontrado.</Alert>

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[220px_1fr]">
      <div className="space-y-3">
        <BookCover book={{ title: form.title || 'Título', author: form.author || 'Autor', cover_url: form.cover_url || null }} />
        <label className="btn-outline w-full cursor-pointer">
          <ImagePlus className="size-4" /> {uploading ? 'Enviando…' : form.cover_url ? 'Trocar capa' : 'Enviar capa'}
          <input type="file" accept="image/*" className="hidden" disabled={uploading}
            onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = '' }} />
        </label>
        {form.cover_url && <button type="button" onClick={() => set('cover_url', '')} className="w-full text-xs text-ink/50 hover:text-clay">Remover capa</button>}
      </div>

      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2"><span className="label">Título *</span><input required className="input" {...bind('title')} /></label>
          <label className="block"><span className="label">Autor(a) *</span><input required className="input" {...bind('author')} /></label>
          <label className="block"><span className="label">Editora</span><input className="input" {...bind('publisher')} /></label>
          <label className="block"><span className="label">ISBN</span><input className="input" inputMode="numeric" {...bind('isbn')} /></label>
          <div>
            <label className="label">Categoria</label>
            <select aria-label="Categoria" className="input" {...bind('category_id')}>
              <option value="">Sem categoria</option>
              {cats.data?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <label className="block"><span className="label">Ano</span><input type="number" className="input" {...bind('year')} /></label>
          <label className="block"><span className="label">Páginas</span><input type="number" min={1} className="input" {...bind('pages')} /></label>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block"><span className="label">Preço (R$) *</span><input required inputMode="decimal" className="input" placeholder="49,90" {...bind('price')} /></label>
          <label className="block"><span className="label">Preço promocional</span><input inputMode="decimal" className="input" placeholder="opcional" {...bind('promo_price')} /></label>
          <label className="block"><span className="label">Estoque *</span><input required type="number" min={0} className="input" {...bind('stock')} /></label>
        </div>

        <label className="block"><span className="label">Sinopse</span><textarea className="input min-h-36" {...bind('description')} /></label>

        <div className="flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-forest" checked={form.active} onChange={e => set('active', e.target.checked)} /> Visível na loja</label>
          <label className="flex items-center gap-2"><input type="checkbox" className="accent-forest" checked={form.featured} onChange={e => set('featured', e.target.checked)} /> Destaque na página inicial</label>
        </div>

        {error && <Alert>{error}</Alert>}
        <div className="flex flex-wrap gap-3">
          <button disabled={busy || uploading} className="btn-primary">{busy ? 'Salvando…' : isNew ? 'Cadastrar livro' : 'Salvar alterações'}</button>
          <Link to="/admin/livros" className="btn-outline">Cancelar</Link>
          {!isNew && <button type="button" onClick={remove} className="btn-outline ml-auto text-clay"><Trash2 className="size-4" /> Excluir</button>}
        </div>
      </div>
    </form>
  )
}
