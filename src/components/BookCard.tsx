import { Link } from 'react-router-dom'
import type { Book } from '../types'
import { money } from '../lib/format'
import { BookCover } from './BookCover'

export function BookCard({ book }: { book: Book }) {
  const promo = book.promo_price != null && Number(book.promo_price) < Number(book.price)
  return (
    <Link to={`/livro/${book.id}`} className="card card-hover group flex flex-col p-2">
      <div className="relative rounded-xl bg-paper-dark p-4 sm:p-5">
        <div aria-hidden><BookCover book={book} className="mx-auto max-w-40 transition group-hover:scale-[1.02]" /></div>
        {promo && <span className="absolute left-3 top-3 rounded bg-sun px-2 py-0.5 text-xs font-bold text-ink">Oferta</span>}
        {book.stock === 0 && <span className="absolute inset-x-3 bottom-3 rounded bg-ink/85 py-1 text-center text-xs font-medium text-white">Esgotado</span>}
      </div>
      <div className="flex flex-1 flex-col px-2 pb-2 pt-3">
        <h3 className="text-[15px] font-semibold leading-snug line-clamp-2 group-hover:underline">{book.title}</h3>
        <p className="mt-0.5 text-xs text-ink/70 line-clamp-1">{book.author}</p>
        <p className="mt-auto pt-2 text-base font-semibold">
          {promo && <span className="mr-1.5 text-xs font-normal text-ink/60 line-through">{money(book.price)}</span>}
          {money(promo ? book.promo_price! : book.price)}
        </p>
      </div>
    </Link>
  )
}

export function BookGrid({ books }: { books: Book[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
      {books.map(b => <BookCard key={b.id} book={b} />)}
    </div>
  )
}
