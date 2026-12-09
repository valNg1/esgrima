import { Link } from 'react-router-dom'
import { techniquesToStrengthen } from '../lib/reinforcement'

export default function ReinforcementList({ items }: { items: ReturnType<typeof techniquesToStrengthen> }) {
  return (
    <details className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Techniques à renforcer{items.length ? ` · ${items.length}` : ''}</summary>
      {items.length ? <ul className="mt-2 space-y-1">
        {items.map(item => <li key={item.id}><Link to={`/capsule/${item.id}`} className="text-gold-light">{item.name}</Link>
          {' · '}{item.efficacy}/5 · {item.count} tentatives confirmées</li>)}
      </ul> : <p className="mt-2">Aucune technique repérée avec au moins quatre tentatives confirmées et une note d’efficacité de 1 à 3.</p>}
    </details>
  )
}
