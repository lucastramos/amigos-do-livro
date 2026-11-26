import type { ReactNode } from 'react'
import { BookOpen, Loader2 } from 'lucide-react'
import { supabaseConfigured } from '../lib/supabase'

export function Spinner({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-ink/60">
      <Loader2 className="size-4 animate-spin" /> {label}
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <BookOpen className="size-10 text-ink/30" />
      <p className="font-serif text-lg">{title}</p>
      {children && <div className="text-sm text-ink/60">{children}</div>}
    </div>
  )
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'info' | 'success' }) {
  const cls = { error: 'bg-red-50 text-red-800 border-red-200', info: 'bg-sky-50 text-sky-900 border-sky-200', success: 'bg-emerald-50 text-emerald-900 border-emerald-200' }[tone]
  return <div className={`rounded-lg border px-3 py-2 text-sm ${cls}`}>{children}</div>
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
      <h1 className="font-serif text-3xl font-extrabold">{children}</h1>
      {sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}
    </div>
  )
}
