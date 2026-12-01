import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ArrowUp, LayoutDashboard, LogOut, Menu, MessageCircle, Search, ShoppingCart, User, X } from 'lucide-react'
import { STORE } from '../config'
import { money } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { SetupNotice, Spinner } from './ui'

const NAV = [
  { to: '/', label: 'Início', end: true },
  { to: '/catalogo', label: 'Catálogo', end: true },
  { to: '/escolas', label: 'Listas escolares' },
  { to: '/catalogo?ofertas=1', label: 'Ofertas' },
  { to: '/contato', label: 'Contato' },
]

function SearchBox({ onDone, autoFocus }: { onDone?: () => void; autoFocus?: boolean }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  function submit(e: FormEvent) {
    e.preventDefault()
    nav(q.trim() ? `/catalogo?q=${encodeURIComponent(q.trim())}` : '/catalogo')
    onDone?.()
  }
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar título, autor ou editora" autoFocus={autoFocus}
        className="input rounded-full border-ink/20 pl-9" aria-label="Buscar livros" type="search" enterKeyHint="search" />
    </form>
  )
}

function Logo({ className = '' }: { className?: string }) {
  return (
    <Link to="/" className={`shrink-0 ${className}`} aria-label={`${STORE.name}: página inicial`}>
      <picture>
        <source media="(min-width: 1024px)" srcSet="/brand/logo-horizontal-fundo-claro.svg" />
        <img src="/brand/logo-empilhado-fundo-claro.svg" alt={STORE.name} width={120} height={44} className="h-10 w-auto lg:h-11" />
      </picture>
    </Link>
  )
}

/** Menu lateral do celular: fecha no X, no fundo escuro, na tecla Esc e ao navegar. */
function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { session, profile, signOut } = useAuth()
  const closeRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey) }
  }, [open, onClose])

  if (!open) return null
  const item = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-12 items-center rounded-md px-3 text-base ${isActive ? 'bg-forest/10 font-semibold text-forest' : 'text-ink hover:bg-ink/5'}`

  // desenhado direto no <body>: dentro do cabeçalho (que tem desfoque) o menu ficaria espremido
  return createPortal(
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} data-testid="menu-backdrop" />
      <nav className="absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col overflow-y-auto bg-white p-4 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <Logo />
          <button ref={closeRef} onClick={onClose} className="grid size-11 place-items-center rounded-md hover:bg-ink/5" aria-label="Fechar menu">
            <X className="size-6" />
          </button>
        </div>
        <div className="flex flex-col gap-1" onClick={onClose}>
          {NAV.map(n => <NavLink key={n.to} to={n.to} end={n.end} className={item}>{n.label}</NavLink>)}
          <hr className="my-2 border-ink/10" />
          {session ? (
            <>
              <NavLink to="/pedidos" className={item}>Meus pedidos</NavLink>
              <NavLink to="/conta" className={item}>Minha conta</NavLink>
              {profile?.is_admin && <NavLink to="/admin" className={item}>Painel da loja</NavLink>}
              <button onClick={signOut} className="flex min-h-12 items-center rounded-md px-3 text-left text-base text-ink hover:bg-ink/5">Sair</button>
            </>
          ) : (
            <NavLink to="/entrar" className={item}>Entrar ou criar conta</NavLink>
          )}
        </div>
      </nav>
    </div>,
    document.body,
  )
}

function Header() {
  const { count, subtotal } = useCart()
  const { session, profile, signOut } = useAuth()
  const [menu, setMenu] = useState(false)
  const [search, setSearch] = useState(false)
  const loc = useLocation()
  useEffect(() => { setMenu(false); setSearch(false) }, [loc.pathname, loc.search])

  const link = ({ isActive }: { isActive: boolean }) =>
    `relative py-2 text-sm transition hover:text-forest ${isActive ? 'font-semibold text-forest after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-forest' : 'text-ink/80'}`
  const iconBtn = 'relative grid size-11 place-items-center rounded-md text-ink hover:bg-ink/5'

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-white/95 backdrop-blur">
      {STORE.freeShippingFrom > 0 && (
        <p className="bg-forest px-3 py-1.5 text-center text-xs font-medium text-white">
          Frete grátis acima de {money(STORE.freeShippingFrom)} <span className="mx-1.5 text-sun">•</span> Retire grátis na loja
        </p>
      )}
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-2 px-2 py-2 sm:px-4 lg:flex lg:gap-6">
        {/* celular: menu e busca à esquerda, logo no centro, conta e carrinho à direita */}
        <div className="flex items-center lg:hidden">
          <button className={iconBtn} onClick={() => setMenu(true)} aria-label="Abrir menu" aria-expanded={menu}><Menu className="size-6" /></button>
          <button className={iconBtn} onClick={() => setSearch(s => !s)} aria-label={search ? 'Fechar busca' : 'Buscar'} aria-expanded={search}>
            {search ? <X className="size-5" /> : <Search className="size-5" />}
          </button>
        </div>
        <Logo className="justify-self-center" />
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Principal">
          {NAV.map(n => <NavLink key={n.to} to={n.to} end={n.end} className={link}>{n.label}</NavLink>)}
        </nav>
        <div className="ml-auto hidden w-64 xl:block"><SearchBox /></div>
        <div className="flex items-center justify-self-end lg:ml-0">
          <button className={`${iconBtn} hidden lg:grid xl:hidden`} onClick={() => setSearch(s => !s)} aria-label="Buscar"><Search className="size-5" /></button>
          {profile?.is_admin && <Link to="/admin" className={`${iconBtn} hidden sm:grid`} title="Painel da loja" aria-label="Painel da loja"><LayoutDashboard className="size-5" /></Link>}
          <Link to={session ? '/pedidos' : '/entrar'} className={iconBtn} title={session ? 'Meus pedidos' : 'Entrar'} aria-label={session ? 'Meus pedidos' : 'Entrar'}>
            <User className="size-5" />
          </Link>
          {session && <button onClick={signOut} className={`${iconBtn} hidden lg:grid`} title="Sair" aria-label="Sair"><LogOut className="size-5" /></button>}
          <Link to="/carrinho" className={iconBtn} aria-label={`Carrinho, ${count} ${count === 1 ? 'item' : 'itens'}${count ? `, ${money(subtotal)}` : ''}`}>
            <ShoppingCart className="size-5" />
            {count > 0 && <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-sun px-1 text-[11px] font-bold text-ink">{count}</span>}
          </Link>
        </div>
      </div>
      {search && <div className="mx-auto max-w-6xl px-3 pb-3 sm:px-4"><SearchBox autoFocus onDone={() => setSearch(false)} /></div>}
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </header>
  )
}

function Footer() {
  const cols = [
    { t: 'Comprar', links: [['Catálogo', '/catalogo'], ['Listas escolares', '/escolas'], ['Ofertas', '/catalogo?ofertas=1'], ['Carrinho', '/carrinho']] },
    { t: 'Sua conta', links: [['Entrar ou criar conta', '/entrar'], ['Meus pedidos', '/pedidos'], ['Meus dados', '/conta']] },
    { t: 'Atendimento', links: [['Contato', '/contato']] },
  ] as const
  return (
    <footer className="mt-20 bg-paper-dark text-sm text-ink/70">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        {cols.map(c => (
          <div key={c.t}>
            <p className="mb-3 font-semibold text-ink">{c.t}</p>
            <ul className="space-y-2">
              {c.links.map(([label, to]) => <li key={to}><Link to={to} className="hover:text-forest hover:underline">{label}</Link></li>)}
              {c.t === 'Atendimento' && (
                <>
                  <li><a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener noreferrer" className="hover:text-forest hover:underline">WhatsApp</a></li>
                  <li><a href={`mailto:${STORE.email}`} className="break-all hover:text-forest hover:underline">{STORE.email}</a></li>
                </>
              )}
            </ul>
          </div>
        ))}
        <div>
          <p className="mb-3 font-semibold text-ink">Visite a loja</p>
          <p>{STORE.address}</p>
          <p className="mt-1">{STORE.hours}</p>
        </div>
      </div>
      <div className="border-t border-ink/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pb-24 pt-4 text-xs sm:pb-4">
          <img src="/brand/logo-horizontal-fundo-claro.svg" alt={STORE.name} width={160} height={20} loading="lazy" className="h-7 w-auto" />
          <p>© {new Date().getFullYear()} {STORE.name}</p>
        </div>
      </div>
    </footer>
  )
}

/** Botões flutuantes: voltar ao topo (aparece ao rolar) e WhatsApp. */
function FloatingButtons() {
  const [show, setShow] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  if (pathname.startsWith('/admin') || pathname === '/checkout') return null
  return (
    <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-3 print:hidden">
      {show && (
        <button onClick={() => window.scrollTo({ top: 0 })} className="grid size-11 place-items-center rounded-full bg-ink text-white shadow-lg hover:bg-ink/85" aria-label="Voltar ao topo">
          <ArrowUp className="size-5" />
        </button>
      )}
      <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noopener noreferrer" aria-label="Falar no WhatsApp"
        className="grid size-14 place-items-center rounded-2xl bg-forest text-white shadow-lg ring-4 ring-white hover:bg-forest-dark">
        <MessageCircle className="size-7" />
      </a>
    </div>
  )
}

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Pular para o conteúdo</a>
      <SetupNotice />
      <Header />
      <main id="conteudo" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:py-8">
        <Suspense fallback={<Spinner />}><Outlet /></Suspense>
      </main>
      <Footer />
      <FloatingButtons />
    </div>
  )
}
