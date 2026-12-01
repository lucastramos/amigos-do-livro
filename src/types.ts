export type Category = { id: string; name: string; slug: string }

export type Book = {
  id: string
  title: string
  author: string
  publisher: string | null
  isbn: string | null
  year: number | null
  pages: number | null
  description: string | null
  price: number
  promo_price: number | null
  stock: number
  cover_url: string | null
  category_id: string | null
  featured: boolean
  active: boolean
  created_at: string
  categories?: Pick<Category, 'name' | 'slug'> | null
}

export type OrderStatus =
  | 'recebido' | 'aguardando_pagamento' | 'pago' | 'em_separacao'
  | 'enviado' | 'pronto_retirada' | 'concluido' | 'cancelado'

export type Address = {
  cep: string; street: string; number: string; complement?: string
  district: string; city: string; state: string
}

export type OrderItem = {
  id: string; book_id: string | null; title: string; author: string
  unit_price: number; quantity: number
}

export type Order = {
  id: string
  code: number
  user_id: string
  status: OrderStatus
  delivery_method: 'entrega' | 'retirada'
  address: Address | null
  payment_method: string
  customer_name: string
  customer_phone: string
  notes: string | null
  subtotal: number
  shipping: number
  total: number
  created_at: string
  order_items?: OrderItem[]
}

export type School = {
  id: string
  name: string
  slug: string
  logo_url: string | null
  description: string | null
  grades: string[]
  sort_order: number
  active: boolean
}

export type SchoolBook = {
  id: string
  school_id: string
  book_id: string
  grade: string
  quantity: number
  books: Book | null
}

export type Profile ={ id: string; full_name: string | null; phone: string | null; is_admin: boolean }
