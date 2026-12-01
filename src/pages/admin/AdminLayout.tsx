import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/admin', label: 'Resumo', end: true },
  { to: '/admin/pedidos', label: 'Pedidos' },
  { to: '/admin/livros', label: 'Livros' },
  { to: '/admin/categorias', label: 'Categorias' },
  { to: '/admin/escolas', label: 'Colégios' },
]

export default function AdminLayout() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-3 font-serif text-3xl font-extrabold"><img src="/brand/icone-azul.svg" alt="" aria-hidden className="size-10" /> Painel</h1>
        <nav className="-mx-4 flex max-w-[calc(100%+2rem)] gap-1 overflow-x-auto rounded-lg bg-paper-dark p-1 sm:mx-0 sm:max-w-full">
          {tabs.map(t => (
            <NavLink key={t.to} to={t.to} end={t.end}
              className={({ isActive }) => `rounded-md px-3 py-1.5 text-sm ${isActive ? 'bg-white font-semibold shadow-sm' : 'text-ink/70 hover:text-ink'}`}>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </>
  )
}
