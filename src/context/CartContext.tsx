import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Book } from '../types'
import { finalPrice } from '../lib/format'

export type CartItem = {
  book_id: string
  title: string
  author: string
  cover_url: string | null
  unit_price: number
  stock: number
  quantity: number
}

type CartState = {
  items: CartItem[]
  count: number
  subtotal: number
  add: (book: Book, qty?: number) => void
  setQty: (bookId: string, qty: number) => void
  remove: (bookId: string) => void
  clear: () => void
}

const KEY = 'livraria:cart'
const CartContext = createContext<CartState | null>(null)

function load(): CartItem[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { return [] }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(load)

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* ignore */ }
  }, [items])

  const value = useMemo<CartState>(() => ({
    items,
    count: items.reduce((n, i) => n + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + i.unit_price * i.quantity, 0),
    add: (book, qty = 1) => setItems(prev => {
      const found = prev.find(i => i.book_id === book.id)
      if (found) {
        return prev.map(i => i.book_id === book.id
          ? { ...i, quantity: Math.min(i.quantity + qty, book.stock), stock: book.stock, unit_price: finalPrice(book) }
          : i)
      }
      return [...prev, {
        book_id: book.id, title: book.title, author: book.author, cover_url: book.cover_url,
        unit_price: finalPrice(book), stock: book.stock, quantity: Math.min(qty, book.stock),
      }]
    }),
    setQty: (id, qty) => setItems(prev => prev.map(i =>
      i.book_id === id ? { ...i, quantity: Math.max(1, Math.min(qty, i.stock)) } : i)),
    remove: id => setItems(prev => prev.filter(i => i.book_id !== id)),
    clear: () => setItems([]),
  }), [items])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart fora do CartProvider')
  return ctx
}
