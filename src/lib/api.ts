import { supabase } from './supabase'
import type { Book, Category, School, SchoolBook } from '../types'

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
    // só letras, números, espaço, ponto, hífen e apóstrofo: impede injetar filtros na consulta
    const term = opts.q.replace(/[^\p{L}\p{N}\s'.-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
    if (!term) return { books: [], total: 0 }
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

// ---------------------------------------------------------------------
// Colégios e listas
// ---------------------------------------------------------------------
export async function fetchSchools(): Promise<School[]> {
  const { data, error } = await supabase.from('schools').select('*')
    .eq('active', true).order('sort_order').order('name')
  if (error) throw error
  return (data ?? []) as School[]
}

export type SchoolWithList = School & { school_books: SchoolBook[] }

export async function fetchSchool(by: { slug: string } | { id: string }): Promise<SchoolWithList | null> {
  let query = supabase.from('schools').select(`*, school_books(*, books(${BOOK_SELECT}))`)
  query = 'slug' in by ? query.eq('slug', by.slug) : query.eq('id', by.id)
  const { data, error } = await query.maybeSingle()
  if (error) throw error
  return data as SchoolWithList | null
}

/** Agrupa a lista por série, na ordem cadastrada no colégio (séries avulsas vão ao fim). */
export function groupByGrade(school: Pick<School, 'grades'>, items: SchoolBook[]) {
  const order = [...school.grades]
  for (const i of items) if (!order.includes(i.grade)) order.push(i.grade)
  return order.map(grade => ({
    grade,
    items: items.filter(i => i.grade === grade)
      .sort((a, b) => (a.books?.title ?? '').localeCompare(b.books?.title ?? '', 'pt-BR')),
  }))
}
