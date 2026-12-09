import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { BADGES_PER_STRIPE, EXPERT_SUCCESSES, expertProgress, nextExpertGoals } from '../lib/expertBadges'
import type { SessionReport } from '../lib/sessionReport'

export default function ExpertProgress({ techniques }: { techniques: { id: string; name: string }[] }) {
  const reports = useRows<SessionReport>('sessionReports')
  if (reports.loading) return null
  const { badgeIds, stripes, towardStripe, successes } = expertProgress(reports.rows)
  const goals = nextExpertGoals(successes, techniques)
  const badgesRemaining = BADGES_PER_STRIPE - towardStripe
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="font-display text-2xl text-bone">Badges Expert et stripes</h2>
      {reports.error ? <p className="text-sm text-ash">Données indisponibles.</p> : <>
        <p className="mt-2 text-gold-light">{badgeIds.length} badge(s) Expert · {stripes} stripe(s) Esgrima</p>
        <p className="text-sm text-ash">{towardStripe} / {BADGES_PER_STRIPE} badges vers la prochaine stripe · encore {badgesRemaining} badge{badgesRemaining > 1 ? 's' : ''}.</p>
        <h3 className="mt-4 font-display text-lg text-bone">Mes prochains badges</h3>
        {goals.length ? <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          {goals.map((goal) => <li key={goal.id} className="rounded-xl border border-line p-3">
            <Link to={`/capsule/${goal.id}`} className="font-semibold text-gold-light">{goal.name}</Link>
            <p className="text-sm text-ash">{goal.count}/{EXPERT_SUCCESSES} · encore {goal.remaining} réussite{goal.remaining > 1 ? 's' : ''} qualifiante{goal.remaining > 1 ? 's' : ''}</p>
          </li>)}
        </ul> : <p className="mt-1 text-sm text-ash">Aucune technique avec une réussite qualifiante en attente de badge.</p>}
      </>}
      <p className="mt-2 text-sm text-ash">Un badge par technique après 10 réussites confirmées en opposition contre un grade équivalent ou supérieur. Une stripe Esgrima tous les cinq badges. Tes anciennes distinctions restent dans ton historique.</p>
    </section>
  )
}
