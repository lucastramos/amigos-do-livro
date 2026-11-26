import { Link } from 'react-router-dom'
import type { Book } from '../types'
import { money } from '../lib/format'
import { BookCover } from './BookCover'

export function BookCard({ book }: { book: Book }) {
  const promo = book.promo_price != null && Number(book.promo_price) < Number(book.price)
  return (
    <Link to={`/livro/${book.id}`} className="group flex flex-col gap-2">
      <div className="relative transition group-hover:-translate-y-1">
        <BookCover book={book} />
        {promo && <span className="absolute left-2 top-2 rounded bg-sun px-1.5 py-0.5 text-[11px] font-bold text-forest-dark">Oferta</span>}
        {book.stock === 0 && <span className="absolute inset-x-2 bottom-2 rounded bg-ink/80 py-1 text-center text-[11px] text-white">Esgotado</span>}
      </div>
      <div>
        <h3 className="font-serif text-[15px] leading-snug line-clamp-2 group-hover:text-forest">{book.title}</h3>
        <p className="text-xs text-ink/60 line-clamp-1">{book.author}</p>
        <p className="mt-1 text-sm font-semibold">
          {promo && <span className="mr-1.5 text-xs font-normal text-ink/50 line-through">{money(book.price)}</span>}
          {money(promo ? book.promo_price! : book.price)}
        </p>
      </div>
    </Link>
  )
}

export function BookGrid({ books }: { books: Book[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {books.map(b => <BookCard key={b.id} book={b} />)}
    </div>
  )
}
