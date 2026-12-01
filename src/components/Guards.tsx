import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Spinner, Empty } from './ui'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/entrar" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <Spinner />
  if (!session) return <Navigate to="/entrar" state={{ from: '/admin' }} replace />
  if (!profile?.is_admin) return <Empty page title="Acesso restrito">Esta área é só para administradores. <Link to="/" className="link-underline">Voltar à loja</Link></Empty>
  return <>{children}</>
}
