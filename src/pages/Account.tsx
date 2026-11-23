import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../lib/format'
import { Alert, PageTitle } from '../components/ui'

export default function Account() {
  const { session, profile, refreshProfile } = useAuth()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<{ tone: 'error' | 'success'; text: string } | null>(null)

  useEffect(() => { setName(profile?.full_name ?? ''); setPhone(profile?.phone ?? '') }, [profile])

  async function saveProfile(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    const { error } = await supabase.from('profiles').update({ full_name: name, phone }).eq('id', session!.user.id)
    if (error) return setMsg({ tone: 'error', text: errMsg(error) })
    await refreshProfile()
    setMsg({ tone: 'success', text: 'Dados atualizados.' })
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    const { error } = await supabase.auth.updateUser({ password })
    if (error) return setMsg({ tone: 'error', text: errMsg(error) })
    setPassword('')
    setMsg({ tone: 'success', text: 'Senha alterada.' })
  }

  return (
    <div className="mx-auto max-w-md">
      <PageTitle sub={session?.user.email}>Minha conta</PageTitle>
      {msg && <div className="mb-4"><Alert tone={msg.tone}>{msg.text}</Alert></div>}
      <form onSubmit={saveProfile} className="card mb-6 space-y-4 p-5">
        <div><label className="label">Nome</label><input className="input" value={name} onChange={e => setName(e.target.value)} /></div>
        <div><label className="label">WhatsApp</label><input className="input" value={phone} onChange={e => setPhone(e.target.value)} /></div>
        <button className="btn-primary">Salvar dados</button>
      </form>
      <form onSubmit={savePassword} className="card space-y-4 p-5">
        <div><label className="label">Nova senha</label><input type="password" minLength={6} required className="input" value={password} onChange={e => setPassword(e.target.value)} /></div>
        <button className="btn-outline">Alterar senha</button>
      </form>
    </div>
  )
}
