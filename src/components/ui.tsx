import type { ReactNode } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { supabaseConfigured } from '../lib/supabase'

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-2 py-16 text-sm text-ink/70">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  )
}

/** Aviso de "nada aqui". Use `page` quando ele for a página inteira (vira o título principal, h1). */
export function Empty({ title, children, page = false }: { title: string; children?: ReactNode; page?: boolean }) {
  const Title = page ? 'h1' : 'h2'
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-paper-dark"><BookOpen className="size-8 text-ink/40" /></span>
      <Title className="text-xl font-semibold">{title}</Title>
      {children && <div className="text-sm text-ink/70">{children}</div>}
    </div>
  )
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  const cls = { error: 'bg-red-50 text-red-800 border-red-200', info: 'bg-sky-50 text-sky-900 border-sky-200', success: 'bg-emerald-50 text-emerald-900 border-emerald-200' }[tone]
  return <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2 text-sm ${cls}`}>{children}</div>
}

export function SetupNotice() {
  if (supabaseConfigured) return null
  return (
    <div className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900">
      Supabase não configurado: crie o arquivo <code>.env</code> com <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> (veja o README).
    </div>
  )
}

export function PageTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-semibold sm:text-4xl">{children}</h1>
      {sub && <p className="mt-2 text-sm text-ink/70">{sub}</p>}
    </div>
  )
}
