import { test as base, expect, type Page, type Route } from '@playwright/test'

// ---------------------------------------------------------------------
// Banco simulado: responde às chamadas que o site faz ao Supabase.
// ---------------------------------------------------------------------
const cat = { name: 'Didáticos', slug: 'didaticos' }
const book = (id: string, title: string, author: string, price: number, stock: number, extra: Record<string, unknown> = {}) => ({
  id, title, author, publisher: 'Moderna', isbn: null, year: 2025, pages: 200, description: 'Uma obra essencial para a escola.',
  price, promo_price: null, stock, cover_url: null, category_id: 'c1', featured: false, active: true,
  created_at: '2026-01-01T00:00:00Z', categories: cat, ...extra,
})

export const BOOKS = [
  book('b1', 'Matemática Bianchini 6', 'Edwaldo Bianchini', 189.9, 10, { featured: true }),
  book('b2', 'Português: Linguagens 6', 'Cereja e Vianna', 175, 5, { promo_price: 159.9, featured: true }),
  book('b3', 'Caderno de Redação', 'Equipe Prevest', 35, 20),
  book('b4', 'Inglês Time Zones 1', 'Cengage', 140, 0),
  book('b5', 'Dom Casmurro', 'Machado de Assis', 29.9, 12, { promo_price: 24.9, category_id: 'c2', categories: { name: 'Literatura brasileira', slug: 'literatura-brasileira' } }),
  book('b6', 'O Pequeno Príncipe', 'Antoine de Saint-Exupéry', 39.9, 1, { category_id: 'c3', categories: { name: 'Infantil e juvenil', slug: 'infantil-juvenil' } }),
]
export const CATEGORIES = [
  { id: 'c1', name: 'Didáticos', slug: 'didaticos' },
  { id: 'c2', name: 'Literatura brasileira', slug: 'literatura-brasileira' },
  { id: 'c3', name: 'Infantil e juvenil', slug: 'infantil-juvenil' },
]
export const SCHOOLS = [
  { id: 's1', name: 'Colégio Prevest', slug: 'colegio-prevest', logo_url: '/escolas/prevest.png', description: 'Do 6º ano ao preparatório ENEM.', grades: ['6º ano', '7º ano', 'Preparatório ENEM'], sort_order: 1, active: true },
  { id: 's2', name: 'Externato São José', slug: 'externato-sao-jose', logo_url: '/escolas/externato-sao-jose.jpg', description: 'Escola para toda a vida.', grades: [], sort_order: 2, active: true },
]
const byId = (id: string) => BOOKS.find(b => b.id === id)!
export const SCHOOL_BOOKS = [
  { id: 'i1', school_id: 's1', book_id: 'b1', grade: '6º ano', quantity: 1, books: byId('b1') },
  { id: 'i2', school_id: 's1', book_id: 'b2', grade: '6º ano', quantity: 1, books: byId('b2') },
  { id: 'i3', school_id: 's1', book_id: 'b3', grade: '6º ano', quantity: 2, books: byId('b3') },
  { id: 'i4', school_id: 's1', book_id: 'b4', grade: '6º ano', quantity: 1, books: byId('b4') },
  { id: 'i5', school_id: 's1', book_id: 'b6', grade: '7º ano', quantity: 1, books: byId('b6') },
]
export const USER = { id: 'u1', email: 'cliente@teste.com' }
const ORDER = {
  id: 'o1', code: 101, user_id: 'u1', status: 'recebido', delivery_method: 'retirada', address: null, payment_method: 'pix',
  customer_name: 'Cliente Teste', customer_phone: '(62) 99999-0000', notes: null, subtotal: 189.9, shipping: 0, total: 189.9,
  created_at: '2026-11-30T12:00:00Z',
  order_items: [{ id: 'oi1', book_id: 'b1', title: 'Matemática Bianchini 6', author: 'Edwaldo Bianchini', unit_price: 189.9, quantity: 1 }],
}

type Row = Record<string, unknown>
function applyFilters(rows: Row[], params: URLSearchParams) {
  let out = rows
  for (const [key, value] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns'].includes(key)) continue
    if (key === 'or') {
      const term = /ilike\.%(.*?)%/.exec(value)?.[1]?.toLowerCase() ?? ''
      out = out.filter(r => ['title', 'author', 'publisher'].some(k => String(r[k] ?? '').toLowerCase().includes(term)))
    } else if (value.startsWith('eq.')) {
      const v = value.slice(3)
      out = out.filter(r => String(r[key]) === v)
    } else if (value === 'not.is.null') {
      out = out.filter(r => r[key] != null)
    }
  }
  return out
}

export type MockState = { requests: string[]; isAdmin: boolean; orders: Row[] }

export async function mockSupabase(page: Page, state: MockState) {
  await page.route('http://supabase.test/**', async (route: Route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    state.requests.push(`${req.method()} ${path}${url.search}`)
    const wantsObject = (req.headers()['accept'] ?? '').includes('pgrst.object')
    const reply = (body: unknown, status = 200) => {
      const n = Array.isArray(body) ? body.length : 1
      return route.fulfill({
        status, contentType: 'application/json', body: JSON.stringify(body),
        headers: { 'content-range': `0-${Math.max(0, n - 1)}/${n}`, 'access-control-expose-headers': 'content-range' },
      })
    }
    const list = (rows: Row[]) => {
      const out = applyFilters(rows, url.searchParams)
      return reply(wantsObject ? (out[0] ?? null) : out)
    }

    if (path.startsWith('/auth/v1/logout')) return route.fulfill({ status: 204, body: '' })
    if (path.startsWith('/auth/v1/user')) return reply({ ...USER, aud: 'authenticated', role: 'authenticated' })
    if (path.startsWith('/auth/v1/')) return reply({ error: 'unsupported' }, 400)

    if (path === '/rest/v1/rpc/create_order') {
      const novo = { ...ORDER, id: 'o-novo', code: 202 }
      state.orders = [novo, ...state.orders]
      return reply(novo)
    }
    if (path === '/rest/v1/books') return list(BOOKS)
    if (path === '/rest/v1/categories') return list(CATEGORIES)
    if (path === '/rest/v1/school_books') return list(SCHOOL_BOOKS)
    if (path === '/rest/v1/schools') {
      const withList = (url.searchParams.get('select') ?? '').includes('school_books(')
      const withCount = (url.searchParams.get('select') ?? '').includes('school_books(count)')
      const rows = SCHOOLS.map(s => withCount
        ? { ...s, school_books: [{ count: SCHOOL_BOOKS.filter(i => i.school_id === s.id).length }] }
        : withList ? { ...s, school_books: SCHOOL_BOOKS.filter(i => i.school_id === s.id) } : s)
      return list(rows)
    }
    if (path === '/rest/v1/profiles') {
      if (req.method() === 'PATCH') return reply([])
      return list([{ id: USER.id, full_name: 'Cliente Teste', phone: '(62) 99999-0000', is_admin: state.isAdmin }])
    }
    if (path === '/rest/v1/orders') {
      if (req.method() !== 'GET') return reply([])
      return list(state.orders)
    }
    return reply([])
  })
  // busca de CEP
  await page.route('https://viacep.com.br/**', route => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify({ logradouro: 'Rua das Flores', bairro: 'Centro', localidade: 'Goiânia', uf: 'GO' }),
  }))
}

function b64url(o: object) {
  return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
}

/** Deixa o navegador "logado" com uma sessão de teste (sem senha real). */
export async function signIn(page: Page) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 24 * 365
  const token = `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: USER.id, email: USER.email, role: 'authenticated', aud: 'authenticated', exp })}.assinatura-de-teste`
  const session = {
    access_token: token, refresh_token: 'refresh-de-teste', token_type: 'bearer', expires_in: 3600 * 24 * 365, expires_at: exp,
    user: { id: USER.id, email: USER.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' },
  }
  await page.addInitScript(s => localStorage.setItem('sb-supabase-auth-token', s), JSON.stringify(session))
}

/** Teste com banco simulado; falha se a página tiver erro de JavaScript. */
export const test = base.extend<{ mock: MockState; pageErrors: string[] }>({
  mock: async ({ page }, use) => {
    const state: MockState = { requests: [], isAdmin: false, orders: [ORDER] }
    await mockSupabase(page, state)
    await use(state)
  },
  pageErrors: [async ({ page }, use) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(e.message))
    await use(errors)
    expect(errors, 'erros de JavaScript na página').toEqual([])
  }, { auto: true }],
})

export { expect }

/** A página não pode rolar para os lados (sinal clássico de layout quebrado no celular). */
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, 'conteúdo mais largo que a tela').toBeLessThanOrEqual(1)
}

export async function cartCount(page: Page) {
  const label = await page.locator('header').getByRole('link', { name: /^Carrinho/ }).getAttribute('aria-label')
  return Number(/Carrinho, (\d+)/.exec(label ?? '')?.[1] ?? 0)
}
