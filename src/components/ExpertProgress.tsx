import { Link } from 'react-router-dom'
import { BADGES_PER_STRIPE, type arsenalProgress } from '../lib/evaluation'

/* Arbitrage DT/PO du 09/12 : un badge = une technique notée 4/5 minimum sur les trois axes dans l'Arsenal ;
 * cinq badges distincts = une stripe. Aucune condition de tentatives ou de réussites en opposition. */
export default function ExpertProgress({ arsenal, loading, error }: { arsenal: ReturnType<typeof arsenalProgress>; loading?: boolean; error?: string | null }) {
  if (loading) return null
  const { badges, stripes, towardStripe, nextGoals } = arsenal
  const badgesRemaining = BADGES_PER_STRIPE - towardStripe
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="font-display text-2xl text-bone">Badges et stripes</h2>
      {error ? <p className="text-sm text-ash">Données indisponibles.</p> : <>
        <p className="mt-2 text-gold-light">{badges.length} badge(s) · {stripes} stripe(s) Esgrima</p>
        <p className="text-sm text-ash">{towardStripe} / {BADGES_PER_STRIPE} badges vers la prochaine stripe · encore {badgesRemaining} badge{badgesRemaining > 1 ? 's' : ''}.</p>
        {badges.length > 0 && <ul aria-label="Mes badges" className="mt-2 flex flex-wrap gap-2">
          {badges.map((b) => <li key={b.id}><Link to={`/capsule/${b.id}`} className="inline-flex rounded-full border border-gold/40 px-3 py-1 text-sm text-gold-light">{b.name}</Link></li>)}
        </ul>}
        <h3 className="mt-4 font-display text-lg text-bone">Mes prochains badges</h3>
        {nextGoals.length ? <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          {nextGoals.map((goal) => <li key={goal.id} className="rounded-xl border border-line p-3">
            <Link to={`/capsule/${goal.id}`} className="font-semibold text-gold-light">{goal.name}</Link>
            <p className="text-sm text-ash">À compléter : {goal.missing.join(', ').toLowerCase()}</p>
          </li>)}
        </ul> : <p className="mt-1 text-sm text-ash">Aucune technique à compléter pour l’instant.</p>}
      </>}
      <p className="mt-2 text-sm text-ash">Un badge par technique notée 4/5 minimum en facilité, efficacité et expérience dans ton arsenal. Une stripe Esgrima tous les cinq badges. Tes anciennes distinctions restent dans ton historique.</p>
    </section>
  )
}
