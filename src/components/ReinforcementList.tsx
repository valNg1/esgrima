import { Link } from 'react-router-dom'
import type { arsenalProgress } from '../lib/evaluation'

type Row = ReturnType<typeof arsenalProgress>['reinforce'][number]
const axisScore = (t: Row, label: string) => label === 'Facilité' ? t.ease : label === 'Efficacité' ? t.efficacy : t.experience

export default function ReinforcementList({ items }: { items: Row[] }) {
  return (
    <details data-testid="profile-reinforcement" className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Techniques à renforcer{items.length ? ` · ${items.length}` : ''}</summary>
      {items.length ? <ul className="mt-2 space-y-1">
        {items.slice(0, 5).map(item => <li key={item.id}><Link to={`/capsule/${item.id}`} className="text-gold-light">{item.name}</Link>
          {' · '}{item.weak.map((label) => `${label.toLowerCase()} ${axisScore(item, label)}/5`).join(', ')}</li>)}
        {items.length > 5 && <li><Link to="/bagage" className="text-gold-light">et {items.length - 5} autre{items.length - 5 > 1 ? 's' : ''} dans mon arsenal</Link></li>}
      </ul> : <p className="mt-2">Aucune technique avec un axe noté sous 4/5.</p>}
    </details>
  )
}
