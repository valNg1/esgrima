import { Link } from 'react-router-dom'
import type { strengthsFromAssessments } from '../lib/profileInsights'

export default function ProfileForces({ forces, error }: { forces: ReturnType<typeof strengthsFromAssessments>; error?: string | null }) {
  return (
    <details data-testid="profile-forces" className="mt-3 text-sm text-ash">
      <summary className="cursor-pointer">Mes forces{forces.length ? ` · ${forces.slice(0, 3).map((t) => t.name).join(', ')}` : ''}</summary>
      {error ? <p className="mt-2">Notes indisponibles : {error}</p> : forces.length ? <>
        <ul className="mt-2 space-y-1">{forces.slice(0, 3).map((t) => <li key={t.id}>
          <Link to={`/capsule/${t.id}`} className="text-gold-light">{t.name}</Link>{` · ${t.efficacy}/5`}</li>)}</ul>
        {forces.length > 3 && <Link to="/bagage" className="mt-1 inline-flex text-gold-light">et {forces.length - 3} autre{forces.length - 3 > 1 ? 's' : ''} dans mon arsenal</Link>}
      </> : <p className="mt-2">Note une technique 4 ou 5 en efficacité dans <Link to="/bagage" className="text-gold-light">Mon arsenal technique</Link> pour la retrouver ici.</p>}
    </details>
  )
}
