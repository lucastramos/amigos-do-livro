import { School as SchoolIcon } from 'lucide-react'
import type { School } from '../types'

export function SchoolLogo({ school, className = '' }: { school: Pick<School, 'name' | 'logo_url'>; className?: string }) {
  return (
    <div className={`relative grid place-items-center overflow-hidden rounded-lg bg-white ${className}`}>
      {school.logo_url
        ? <img src={school.logo_url} alt={`Logo ${school.name}`} loading="lazy" className="absolute inset-0 size-full object-contain p-3" />
        : <SchoolIcon className="size-1/3 text-ink/25" />}
    </div>
  )
}
