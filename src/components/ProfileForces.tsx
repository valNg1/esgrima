import { Link } from 'react-router-dom'
import type { arsenalProgress } from '../lib/evaluation'

type Badges = ReturnType<typeof arsenalProgress>['badges']

export default function ProfileForces({ forces, promising = [], error }: { forces: Badges; promising?: Badges; error?: string | null }) {
  return (
    <details data-testid="profile-forces" className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Mes forces · {forces.length} badge{forces.length > 1 ? 's' : ''}{forces.length ? ` · ${forces.slice(0, 3).map((t) => t.name).join(', ')}` : ''}</summary>
      {error ? <p className="mt-2">Notes indisponibles : {error}</p> : forces.length ? <>
        <ul className="mt-2 space-y-1">{forces.slice(0, 5).map((t) => <li key={t.id}>
          <Link to={`/capsule/${t.id}`} className="text-gold-light">{t.name}</Link>{` · ${t.ease}/${t.efficacy}/${t.experience}`}</li>)}</ul>
        {forces.length > 5 && <Link to="/bagage" className="mt-1 inline-flex text-gold-light">et {forces.length - 5} autre{forces.length - 5 > 1 ? 's' : ''} dans mon arsenal</Link>}
      </> : promising.length ? <>
        <p className="mt-2">Aucun badge encore, mais {promising.length} technique{promising.length > 1 ? 's' : ''} déjà à 4/5 ou plus : complète leurs axes manquants dans <Link to="/bagage" className="text-gold-light">Mon arsenal technique</Link> pour obtenir les badges.</p>
        <ul className="mt-2 space-y-1">{promising.slice(0, 5).map((t) => <li key={t.id}>
          <Link to={`/capsule/${t.id}`} className="text-gold-light">{t.name}</Link>{` · manque ${t.missing.join(', ').toLowerCase()}`}</li>)}</ul>
      </> : <p className="mt-2">Note une technique 4/5 minimum sur les trois axes (facilité, efficacité, expérience) dans <Link to="/bagage" className="text-gold-light">Mon arsenal technique</Link> pour obtenir un badge.</p>}
    </details>
  )
}
