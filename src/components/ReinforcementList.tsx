import { Link } from 'react-router-dom'
import type { reinforcementOverview } from '../lib/profileInsights'

type Overview = ReturnType<typeof reinforcementOverview>

export default function ReinforcementList({ items, waiting = [] }: { items: Overview['items']; waiting?: Overview['waiting'] }) {
  return (
    <details data-testid="profile-reinforcement" className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Techniques à renforcer{items.length ? ` · ${items.length}` : ''}</summary>
      {items.length ? <ul className="mt-2 space-y-1">
        {items.map(item => <li key={item.id}><Link to={`/capsule/${item.id}`} className="text-gold-light">{item.name}</Link>
          {' · '}{item.efficacy}/5 · {item.count} tentatives confirmées</li>)}
      </ul> : <p className="mt-2">Aucune technique repérée avec au moins quatre tentatives confirmées et une note d’efficacité de 1 à 3.</p>}
      {waiting.length > 0 && <div className="mt-2">
        <p>Notées 1 à 3, en attente de plus de trois tentatives confirmées en compte rendu :</p>
        <ul className="mt-1 space-y-1">{waiting.map(item => <li key={item.id}>
          <Link to={`/capsule/${item.id}`} className="text-gold-light">{item.name}</Link>{` · ${item.efficacy}/5 · ${item.count} tentative${item.count > 1 ? 's' : ''}`}
        </li>)}</ul>
      </div>}
    </details>
  )
}
