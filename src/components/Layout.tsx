import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { BookOpen, LogOut, Menu, Search, ShoppingBag, User, X, LayoutDashboard } from 'lucide-react'
import { STORE } from '../config'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { SetupNotice } from './ui'

function SearchBox({ onDone }: { onDone?: () => void }) {
  const [q, setQ] = useState('')
  const nav = useNavigate()
  function submit(e: FormEvent) {
    e.preventDefault()
    nav(q.trim() ? `/catalogo?q=${encodeURIComponent(q.trim())}` : '/catalogo')
    onDone?.()
  }
  return (
    <form onSubmit={submit} className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/40" />
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar título, autor ou editora"
        className="input pl-9" aria-label="Buscar livros" />
    </form>
  )
}

function Header() {
  const { count } = useCart()
  const { session, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const link = ({ isActive }: { isActive: boolean }) =>
    `text-sm ${isActive ? 'text-forest font-semibold' : 'text-ink/70 hover:text-ink'}`

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <button className="md:hidden" onClick={() => setOpen(o => !o)} aria-label="Menu">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to="/" className="flex items-center gap-2">
          <BookOpen className="size-6 text-forest" />
          <span className="font-serif text-xl font-bold">{STORE.name}</span>
        </Link>
        <nav className="ml-4 hidden items-center gap-5 md:flex">
          <NavLink to="/catalogo" className={link}>Catálogo</NavLink>
          <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
          <NavLink to="/contato" className={link}>Contato</NavLink>
        </nav>
        <div className="ml-auto hidden max-w-xs flex-1 md:block"><SearchBox /></div>
        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {profile?.is_admin && (
            <Link to="/admin" className="btn-outline px-2.5 py-2" title="Painel"><LayoutDashboard className="size-4" /></Link>
          )}
          {session ? (
            <>
              <Link to="/pedidos" className="btn-outline px-2.5 py-2" title="Meus pedidos"><User className="size-4" /></Link>
              <button onClick={signOut} className="btn-outline hidden px-2.5 py-2 sm:inline-flex" title="Sair"><LogOut className="size-4" /></button>
            </>
          ) : (
            <Link to="/entrar" className="btn-outline px-3 py-2">Entrar</Link>
          )}
          <Link to="/carrinho" className="btn-primary relative px-3 py-2" aria-label="Carrinho">
            <ShoppingBag className="size-4" />
            {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-clay text-[11px] font-bold text-white">{count}</span>}
          </Link>
        </div>
      </div>
      {open && (
        <div className="space-y-3 border-t border-ink/10 px-4 py-3 md:hidden">
          <SearchBox onDone={() => setOpen(false)} />
          <nav className="flex flex-col gap-2" onClick={() => setOpen(false)}>
            <NavLink to="/catalogo" className={link}>Catálogo</NavLink>
            <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
            <NavLink to="/contato" className={link}>Contato</NavLink>
            {session && <button onClick={signOut} className="text-left text-sm text-ink/70">Sair</button>}
          </nav>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-20 bg-forest text-paper/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <p className="font-serif text-lg text-paper">{STORE.name}</p>
          <p className="mt-1">{STORE.tagline}</p>
        </div>
        <div>
          <p className="font-semibold text-paper">Visite a loja</p>
          <p className="mt-1">{STORE.address}</p>
          <p>{STORE.hours}</p>
        </div>
        <div>
          <p className="font-semibold text-paper">Fale com a gente</p>
          <a className="mt-1 block hover:text-paper" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="block hover:text-paper" href={`mailto:${STORE.email}`}>{STORE.email}</a>
        </div>
      </div>
      <p className="border-t border-paper/10 py-4 text-center text-xs">© {new Date().getFullYear()} {STORE.name}</p>
    </footer>
  )
}

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <SetupNotice />
      <Header />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8"><Outlet /></main>
      <Footer />
    </div>
  )
}
