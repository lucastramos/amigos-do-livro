import { Link } from 'react-router-dom'
import type { School } from '../types'
import { SchoolLogo } from './SchoolLogo'

export function SchoolCard({ school }: { school: School }) {
  return (
    <Link to={`/escolas/${school.slug}`} className="card card-hover group flex flex-col p-2">
      <SchoolLogo school={school} className="aspect-[3/2] w-full rounded-xl" />
      <div className="flex flex-1 flex-col px-3 pb-3 pt-4">
        <p className="text-lg font-semibold leading-tight">{school.name}</p>
        {school.description && <p className="mt-1 text-sm text-ink/70 line-clamp-2">{school.description}</p>}
        <span className="btn-primary mt-4 self-start">Ver lista de livros</span>
      </div>
    </Link>
  )
}
