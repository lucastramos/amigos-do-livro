import { BookOpen } from 'lucide-react'
import type { Book } from '../types'

const PALETTE = ['#2f5492', '#22406f', '#b5532f', '#3d6b5a', '#6b4e3b', '#7a3b4f']

/** Capa do livro. Sem foto, desenha uma capa provisória; `compact` é para miniaturas (sem texto). */
export function BookCover({ book, className = '', compact = false }: {
  book: Pick<Book, 'title' | 'author' | 'cover_url'>; className?: string; compact?: boolean
}) {
  if (book.cover_url) {
    return <img src={book.cover_url} alt={compact ? '' : `Capa de ${book.title}`} loading="lazy" decoding="async"
      width={200} height={300} className={`aspect-[2/3] w-full rounded-md object-cover shadow-sm ${className}`} />
  }
  const color = PALETTE[[...book.title].reduce((n, c) => n + c.charCodeAt(0), 0) % PALETTE.length]
  if (compact) {
    return (
      <div style={{ background: color }} aria-hidden className={`grid aspect-[2/3] w-full place-items-center rounded-md text-white/80 shadow-sm ${className}`}>
        <BookOpen className="size-1/2 max-h-5 max-w-5" />
      </div>
    )
  }
  return (
    <div style={{ background: color }} role="img" aria-label={`Capa de ${book.title}`}
      className={`flex aspect-[2/3] w-full flex-col justify-between overflow-hidden rounded-md p-3 text-white shadow-sm ${className}`}>
      <span className="text-sm font-semibold leading-tight line-clamp-4">{book.title}</span>
      <span className="text-[11px] opacity-80 line-clamp-2">{book.author}</span>
    </div>
  )
}
