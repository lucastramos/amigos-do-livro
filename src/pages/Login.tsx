import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../lib/format'
import { Alert } from '../components/ui'

const TRANSLATE: Record<string, string> = {
  'Invalid login credentials': 'E-mail ou senha incorretos.',
  'User already registered': 'Já existe uma conta com este e-mail.',
  'Email not confirmed': 'Confirme seu e-mail antes de entrar (veja sua caixa de entrada).',
}

export default function Login() {
  const { session } = useAuth()
  const loc = useLocation()
  const from = (loc.state as { from?: string } | null)?.from ?? '/'
  const [mode, setMode] = useState<'entrar' | 'cadastrar' | 'recuperar'>('entrar')
  const [form, setForm] = useState({ name: '', phone: '', email: '', password: '' })
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to={from} replace />

  const up = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [k]: e.target.value }))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg(null)
    try {
      if (mode === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email: form.email, password: form.password })
        if (error) throw error
      } else if (mode === 'cadastrar') {
        const { data, error } = await supabase.auth.signUp({
          email: form.email, password: form.password,
          options: { data: { full_name: form.name, phone: form.phone } },
        })
        if (error) throw error
        if (!data.session) setMsg({ tone: 'success', text: 'Conta criada! Enviamos um link de confirmação para o seu e-mail.' })
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email, { redirectTo: `${location.origin}/conta` })
        if (error) throw error
        setMsg({ tone: 'success', text: 'Se o e-mail estiver cadastrado, você vai receber um link para redefinir a senha.' })
      }
    } catch (err) {
      const m = errMsg(err)
      setMsg({ tone: 'error', text: TRANSLATE[m] ?? m })
    } finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-sm">
      <img src="/brand/icone-transparente.svg" alt="" aria-hidden className="mx-auto mb-3 size-16" />
      <h1 className="mb-6 text-center font-serif text-3xl font-extrabold">
        {mode === 'entrar' ? 'Entrar' : mode === 'cadastrar' ? 'Criar conta' : 'Recuperar senha'}
      </h1>
      <form onSubmit={submit} className="card space-y-4 p-6">
        {mode === 'cadastrar' && (
          <>
            <label className="block"><span className="label">Nome completo</span><input required className="input" value={form.name} onChange={up('name')} /></label>
            <label className="block"><span className="label">WhatsApp</span><input required className="input" inputMode="tel" placeholder="(62) 99999-9999" value={form.phone} onChange={up('phone')} /></label>
          </>
        )}
        <label className="block"><span className="label">E-mail</span><input required type="email" className="input" value={form.email} onChange={up('email')} /></label>
        {mode !== 'recuperar' && (
          <label className="block"><span className="label">Senha</span><input required type="password" minLength={8} className="input" value={form.password} onChange={up('password')} /></label>
        )}
        {msg && <Alert tone={msg.tone}>{msg.text}</Alert>}
        <button disabled={busy} className="btn-primary w-full">{busy ? 'Aguarde…' : mode === 'entrar' ? 'Entrar' : mode === 'cadastrar' ? 'Criar conta' : 'Enviar link'}</button>
        <div className="flex justify-between text-sm">
          {mode !== 'entrar'
            ? <button type="button" className="text-forest hover:underline" onClick={() => { setMode('entrar'); setMsg(null) }}>Já tenho conta</button>
            : <button type="button" className="text-forest hover:underline" onClick={() => { setMode('cadastrar'); setMsg(null) }}>Criar conta</button>}
          {mode === 'entrar' && <button type="button" className="text-ink/60 hover:underline" onClick={() => { setMode('recuperar'); setMsg(null) }}>Esqueci a senha</button>}
        </div>
      </form>
    </div>
  )
}
