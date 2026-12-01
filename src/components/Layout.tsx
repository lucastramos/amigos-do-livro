import { useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, Menu, Search, ShoppingBag, User, X, LayoutDashboard } from 'lucide-react'
import { STORE } from '../config'
import { money } from '../lib/format'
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
        className="input bg-paper-dark border-transparent pl-9 focus:bg-white" aria-label="Buscar livros" />
    </form>
  )
}

function Header() {
  const { count } = useCart()
  const { session, profile, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const link = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-sm font-semibold transition ${isActive ? 'text-forest after:absolute after:inset-x-0 after:-bottom-[9px] after:h-[3px] after:rounded-full after:bg-sun' : 'text-ink/75 hover:text-forest'}`
  const iconBtn = 'inline-flex items-center justify-center rounded-lg p-2 text-ink hover:bg-ink/5'

  return (
    <header className="sticky top-0 z-30 bg-white">
      <div className="bg-forest px-3 py-1.5 text-center text-xs font-medium text-white">
        {STORE.freeShippingFrom > 0 && <>Frete grátis acima de {money(STORE.freeShippingFrom)} <span className="mx-1.5 text-sun">•</span></>}
        Retire grátis na loja
      </div>
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-3 py-2.5 sm:px-4">
        <button className={`${iconBtn} md:hidden`} onClick={() => setOpen(o => !o)} aria-label="Menu">
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
        <Link to="/" className="shrink-0" aria-label={`${STORE.name} — início`}>
          <img src="/brand/logo-empilhado-fundo-claro.svg" alt={STORE.name} className="h-11 w-auto md:hidden" />
          <img src="/brand/logo-horizontal-fundo-claro.svg" alt={STORE.name} className="hidden h-12 w-auto md:block" />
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
            <Link to="/entrar" className={iconBtn} title="Entrar"><User className="size-5" /><span className="ml-1.5 hidden text-sm font-medium sm:inline">Entrar</span></Link>
          )}
          <Link to="/carrinho" className="relative ml-1 inline-flex items-center justify-center rounded-lg bg-sun p-2.5 text-ink hover:bg-[#f5c454]" aria-label="Carrinho">
            <ShoppingBag className="size-5" />
            {count > 0 && <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-forest text-[11px] font-bold text-white ring-2 ring-white">{count}</span>}
          </Link>
        </div>
      </div>
      <div className="hidden border-y border-ink/10 md:block">
        <nav className="mx-auto flex max-w-6xl items-center gap-7 px-4 py-2">
          <NavLink to="/" end className={link}>Início</NavLink>
          <NavLink to="/catalogo" end className={link}>Catálogo</NavLink>
          <NavLink to="/escolas" className={link}>Listas escolares</NavLink>
          <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
          <NavLink to="/contato" className={link}>Contato</NavLink>
          <div className="ml-auto w-72 lg:hidden"><SearchBox /></div>
        </nav>
      </div>
      <div className="border-b border-ink/10 px-3 pb-2.5 md:hidden"><SearchBox /></div>
      {open && (
        <div className="border-b border-ink/10 bg-white px-4 py-3 shadow-md md:hidden">
          <nav className="flex flex-col gap-3" onClick={() => setOpen(false)}>
            <NavLink to="/" end className={link}>Início</NavLink>
            <NavLink to="/catalogo" end className={link}>Catálogo</NavLink>
            <NavLink to="/escolas" className={link}>Listas escolares</NavLink>
            <NavLink to="/catalogo?ofertas=1" className={link}>Ofertas</NavLink>
            <NavLink to="/contato" className={link}>Contato</NavLink>
            {session && <button onClick={signOut} className="text-left text-sm font-semibold text-ink/75">Sair</button>}
          </nav>
        </div>
      )}
    </header>
  )
}

function Footer() {
  return (
    <footer className="mt-20 border-t-4 border-sun bg-ink text-white/75">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
        <div>
          <img src="/brand/logo-empilhado-fundo-preto.svg" alt={STORE.name} className="h-14 w-auto" />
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
      <p className="border-t border-white/10 py-4 text-center text-xs">© {new Date().getFullYear()} {STORE.name}</p>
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
