import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, Minus, Plus, ShoppingBag, MessageCircle } from 'lucide-react'
import { fetchBook, fetchBooks } from '../lib/api'
import { useAsync } from '../lib/useAsync'
import { useCart } from '../context/CartContext'
import { money } from '../lib/format'
import { STORE } from '../config'
import { BookCover } from '../components/BookCover'
import { BookGrid } from '../components/BookCard'
import { Alert, Empty, Spinner } from '../components/ui'

export default function BookDetail() {
  const { id = '' } = useParams()
  const nav = useNavigate()
  const { add, items } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  const { data, loading, error } = useAsync(async () => {
    const book = await fetchBook(id)
    const related = book?.category_id
      ? (await fetchBooks({ categoryId: book.category_id, limit: 6 })).books.filter(b => b.id !== book.id).slice(0, 5)
      : []
    return { book, related }
  }, [id])

  if (loading) return <Spinner />
  if (error) return <Alert>{error}</Alert>
  const book = data?.book
  if (!book || !book.active) return <Empty page title="Livro não encontrado"><Link to="/catalogo" className="link-underline">Voltar ao catálogo</Link></Empty>

  const promo = book.promo_price != null && Number(book.promo_price) < Number(book.price)
  const inCart = items.find(i => i.book_id === book.id)?.quantity ?? 0
  const available = book.stock - inCart

  function addToCart() {
    add(book!, qty)
    setAdded(true)
    setQty(1)
  }

  const details: [string, string | number | null][] = [
    ['Editora', book.publisher], ['Ano', book.year], ['Páginas', book.pages], ['ISBN', book.isbn], ['Categoria', book.categories?.name ?? null],
  ]

  return (
    <>
      {/* se a pessoa chegou por um link direto, "Voltar" leva ao catálogo em vez de sair do site */}
      <button onClick={() => ((window.history.state?.idx ?? 0) > 0 ? nav(-1) : nav('/catalogo'))}
        className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-forest hover:underline"><ChevronLeft className="size-4" /> Voltar</button>
      <div className="grid gap-10 md:grid-cols-[280px_1fr]">
        <div className="mx-auto w-full max-w-[280px]"><BookCover book={book} /></div>
        <div>
          <h1 className="font-serif text-3xl leading-tight sm:text-4xl">{book.title}</h1>
          <p className="mt-2 text-lg text-ink/70">{book.author}</p>

          <div className="mt-6 flex items-baseline gap-3">
            {promo && <span className="text-ink/50 line-through">{money(book.price)}</span>}
            <span className="text-3xl font-semibold text-forest">{money(promo ? book.promo_price! : book.price)}</span>
          </div>
          <p className="mt-1 text-sm text-ink/60">
            {book.stock === 0 ? 'Esgotado' : book.stock <= 3 ? `Últimas ${book.stock} unidades` : 'Em estoque'}
          </p>

          {book.stock > 0 ? (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-lg border border-ink/15 bg-white">
                <button className="grid size-11 place-items-center disabled:opacity-30" disabled={qty <= 1} onClick={() => setQty(q => q - 1)} aria-label="Diminuir"><Minus className="size-4" /></button>
                <span className="w-8 text-center text-sm">{qty}</span>
                <button className="grid size-11 place-items-center disabled:opacity-30" disabled={qty >= available} onClick={() => setQty(q => q + 1)} aria-label="Aumentar"><Plus className="size-4" /></button>
              </div>
              <button onClick={addToCart} disabled={available <= 0} className="btn-primary px-6">
                <ShoppingBag className="size-4" /> {available <= 0 ? 'Todo o estoque já está no carrinho' : 'Adicionar ao carrinho'}
              </button>
            </div>
          ) : (
            <a href={`https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(`Olá! Gostaria de encomendar o livro "${book.title}" (${book.author}).`)}`}
              target="_blank" rel="noreferrer" className="btn-outline mt-6"><MessageCircle className="size-4" /> Encomendar pelo WhatsApp</a>
          )}
          {added && (
            <div className="mt-4"><Alert tone="success">Adicionado ao carrinho. <Link to="/carrinho" className="font-semibold underline">Ir para o carrinho</Link></Alert></div>
          )}

          {book.description && (
            <div className="mt-8">
              <h2 className="mb-2 font-serif text-xl">Sinopse</h2>
              <p className="whitespace-pre-line leading-relaxed text-ink/80">{book.description}</p>
            </div>
          )}

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {details.filter(([, v]) => v != null && v !== '').map(([k, v]) => (
              <div key={k}><dt className="text-ink/50">{k}</dt><dd className="font-medium">{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>

      {data!.related.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 font-serif text-2xl">Da mesma categoria</h2>
          <BookGrid books={data!.related} />
        </section>
      )}
    </>
  )
}
