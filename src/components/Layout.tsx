import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Search, ShoppingBag, User, X, LayoutDashboard } from 'lucide-react'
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
        className="input border-0 pl-9 shadow-sm" aria-label="Buscar livros" />
    </form>
  )
}

function Header() {
  const { count } = useCart()
  const { session, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const link = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium ${isActive ? 'text-sun' : 'text-white/85 hover:text-white'}`
  const iconBtn = 'inline-flex items-center justify-center rounded-lg p-2 text-white hover:bg-white/10'

  return (
    <header className="sticky top-0 z-30 bg-forest shadow-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-4">
        <button className={`${iconBtn} md:hidden`} onClick={() => setOpen(o => !o)} aria-label="Menu">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to="/" className="shrink-0" aria-label={`${STORE.name} — início`}>
          <img src="/brand/logo-empilhado-transparente-escuro.svg" alt={STORE.name} className="h-11 w-auto md:hidden" />
          <img src="/brand/logo-horizontal-transparente-escuro.svg" alt={STORE.name} className="hidden h-11 w-auto md:block" />
        </Link>
        <div className="ml-auto hidden max-w-sm flex-1 lg:block"><SearchBox /></div>
        <div className="ml-auto flex items-center gap-0.5 lg:ml-2">
          {profile?.is_admin && (
            <Link to="/admin" className={iconBtn} title="Painel"><LayoutDashboard className="size-5" /></Link>
          )}
          {session ? (
            <>
              <Link to="/pedidos" className={iconBtn} title="Meus pedidos"><User className="size-5" /></Link>
              <button onClick={signOut} className={`${iconBtn} hidden sm:inline-flex`} title="Sair"><LogOut className="size-5" /></button>
            </>
          ) : (
            <Link to="/entrar" className={iconBtn} title="Entrar"><User className="size-5" /><span className="ml-1.5 hidden text-sm sm:inline">Entrar</span></Link>
          )}
          <Link to="/carrinho" className="relative ml-1 inline-flex items-center justify-center rounded-lg bg-sun p-2.5 text-forest-dark hover:bg-[#f5c454]" aria-label="Carrinho">
            <ShoppingBag className="size-5" />
            {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-white text-[11px] font-bold text-forest-dark ring-2 ring-forest">{count}</span>}
          </Link>
        </div>
      </div>
      <div className="hidden border-t border-white/10 md:block">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-2">
          <NavLink to="/" end className={link}>Início</NavLink>
          <NavLink to="/catalogo" end className={link}>Catálogo</NavLink>
          <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
          <NavLink to="/contato" className={link}>Contato</NavLink>
          <div className="ml-auto lg:hidden w-72"><SearchBox /></div>
        </nav>
      </div>
      <div className="border-t border-white/10 px-3 pb-2.5 pt-2 md:hidden"><SearchBox /></div>
      {open && (
        <div className="border-t border-white/10 bg-forest-dark px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-3" onClick={() => setOpen(false)}>
            <NavLink to="/" end className={link}>Início</NavLink>
            <NavLink to="/catalogo" end className={link}>Catálogo</NavLink>
            <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
            <NavLink to="/contato" className={link}>Contato</NavLink>
            {session && <button onClick={signOut} className="text-left text-sm text-white/85">Sair</button>}
          </nav>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-20 border-t-4 border-sun bg-forest text-white/80">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <img src="/brand/logo-empilhado-transparente-escuro.svg" alt={STORE.name} className="h-14 w-auto" />
          <p className="mt-3">{STORE.tagline}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Visite a loja</p>
          <p className="mt-1">{STORE.address}</p>
          <p>{STORE.hours}</p>
        </div>
        <div>
          <p className="font-semibold text-white">Fale com a gente</p>
          <a className="mt-1 block hover:text-white" href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="block hover:text-white" href={`mailto:${STORE.email}`}>{STORE.email}</a>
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
