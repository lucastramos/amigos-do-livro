import { Clock, Mail, MapPin, MessageCircle } from 'lucide-react'
import { STORE } from '../config'
import { PageTitle } from '../components/ui'

export default function Contact() {
  const rows = [
    { icon: MapPin, t: 'Endereço', d: STORE.address },
    { icon: Clock, t: 'Horário', d: STORE.hours },
    { icon: Mail, t: 'E-mail', d: <a className="text-forest hover:underline" href={`mailto:${STORE.email}`}>{STORE.email}</a> },
  ]
  return (
    <div className="mx-auto max-w-2xl">
      <img src="/brand/logo-horizontal-fundo-claro.svg" alt="" aria-hidden className="mb-6 h-14 w-auto" />
      <PageTitle sub="Procurando um título que não está no site? A gente encomenda para você.">Contato</PageTitle>
      <div className="card divide-y divide-ink/10">
        {rows.map(({ icon: Icon, t, d }) => (
          <div key={t} className="flex items-start gap-3 p-4"><Icon className="mt-0.5 size-5 text-forest" /><div><p className="text-sm text-ink/50">{t}</p><p>{d}</p></div></div>
        ))}
      </div>
      <a href={`https://wa.me/${STORE.whatsapp}`} target="_blank" rel="noreferrer" className="btn-primary mt-6"><MessageCircle className="size-4" /> Chamar no WhatsApp</a>
    </div>
  )
}
