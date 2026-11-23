import type { Book } from '../types'

const PALETTE = ['#1f3d33', '#b5532f', '#3b4a6b', '#6b4e3b', '#4f5d3a', '#7a3b4f']

export function BookCover({ book, className = '' }: { book: Pick<Book, 'title' | 'author' | 'cover_url'>; className?: string }) {
  if (book.cover_url) {
    return <img src={book.cover_url} alt={`Capa de ${book.title}`} loading="lazy"
      className={`aspect-[2/3] w-full rounded-md object-cover shadow-sm ${className}`} />
  }
  const color = PALETTE[[...book.title].reduce((n, c) => n + c.charCodeAt(0), 0) % PALETTE.length]
  return (
    <div style={{ background: color }}
      className={`flex aspect-[2/3] w-full flex-col justify-between rounded-md p-3 text-paper shadow-sm ${className}`}>
      <span className="font-serif text-sm leading-tight font-semibold line-clamp-4">{book.title}</span>
      <span className="text-[11px] opacity-80 line-clamp-2">{book.author}</span>
    </div>
  )
}
