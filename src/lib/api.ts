import { supabase } from './supabase'
import type { Book, Category } from '../types'

export const BOOK_SELECT = '*, categories(name, slug)'

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('id, name, slug').order('name')
  if (error) throw error
  return data ?? []
}

export type BookQuery = {
  q?: string
  categoryId?: string
  offers?: boolean
  featured?: boolean
  sort?: 'recentes' | 'menor_preco' | 'maior_preco' | 'titulo'
  limit?: number
  page?: number
  pageSize?: number
}

export async function fetchBooks(opts: BookQuery = {}): Promise<{ books: Book[]; total: number }> {
  let query = supabase.from('books').select(BOOK_SELECT, { count: 'exact' }).eq('active', true)
  if (opts.q) {
    const term = opts.q.replace(/[%,()]/g, ' ').trim()
    query = query.or(`title.ilike.%${term}%,author.ilike.%${term}%,publisher.ilike.%${term}%,isbn.ilike.%${term}%`)
  }
  if (opts.categoryId) query = query.eq('category_id', opts.categoryId)
  if (opts.offers) query = query.not('promo_price', 'is', null)
  if (opts.featured) query = query.eq('featured', true)

  switch (opts.sort) {
    case 'menor_preco': query = query.order('price', { ascending: true }); break
    case 'maior_preco': query = query.order('price', { ascending: false }); break
    case 'titulo': query = query.order('title'); break
    default: query = query.order('created_at', { ascending: false })
  }

  if (opts.pageSize) {
    const from = ((opts.page ?? 1) - 1) * opts.pageSize
    query = query.range(from, from + opts.pageSize - 1)
  } else if (opts.limit) {
    query = query.limit(opts.limit)
  }

  const { data, error, count } = await query
  if (error) throw error
  return { books: (data ?? []) as Book[], total: count ?? 0 }
}

export async function fetchBook(id: string): Promise<Book | null> {
  const { data, error } = await supabase.from('books').select(BOOK_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return data as Book | null
}
