import { NavLink, Outlet } from 'react-router-dom'

const tabs = [
  { to: '/admin', label: 'Resumo', end: true },
  { to: '/admin/pedidos', label: 'Pedidos' },
  { to: '/admin/livros', label: 'Livros' },
  { to: '/admin/categorias', label: 'Categorias' },
]

export default function AdminLayout() {
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl">Painel</h1>
        <nav className="flex gap-1 rounded-lg bg-paper-dark p-1">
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
