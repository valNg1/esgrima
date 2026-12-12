import { Link } from 'react-router-dom'
import { Chevron } from './Icons'
import { Trajectory } from './FighterJourney'
import { BADGES_PER_STRIPE } from '../lib/evaluation'
import { stripesText } from '../lib/profileInsights'
import type { useFighterData } from '../hooks/useFighterData'

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

/* Pré-UAT PO du 12/12 : emplacement principal unique de « Ma progression » = onglet Progression (en tête, seul contenu). */
export default function MaProgression({ data }: { data: ReturnType<typeof useFighterData> }) {
  const { p, statusAvailable, status, stripes, arsenal, profiles, declared, level, recos } = data
  if (!status) return null
  const goals = arsenal.nextGoals
  const unlocked = p.conquistas.filter((c) => c.state === 'unlocked').length
  return (
    <section data-home="progression" aria-labelledby="progression-title" className="carbon min-w-0 rounded-3xl border border-line p-4 sm:p-6">
      <h2 id="progression-title" className="font-fight text-4xl text-bone sm:text-5xl">Ma progression</h2>
      {statusAvailable && (status.next ? (
        <p className="mt-3 text-sm text-ash">Vers <strong className="text-bone">{status.next.name}</strong> ({nf(status.next.hours)} h et {status.next.stripes} stripes) · encore {nf(status.remainingHours)} h · {stripesText(stripes, status.remainingStripes)}.</p>
      ) : <p className="mt-3 text-gold-light">Statut le plus élevé atteint.</p>)}
      {statusAvailable && !profiles.loading && <Trajectory declared={declared} stripes={stripes} badges={arsenal.badges.length} level={level} goal={recos[0]} />}
      {statusAvailable && <details className="mt-3 text-sm text-ash">
        <summary className="cursor-pointer">Prochains badges et stripes</summary>
        <p className="mt-1">{arsenal.badges.length} badge(s) · encore {BADGES_PER_STRIPE - arsenal.towardStripe} badge(s) avant la prochaine stripe.</p>
        {goals.length > 0 && <ul data-testid="next-badges" className="mt-1 space-y-1">{goals.map((goal) => (
          <li key={goal.id}><Link className="text-gold-light" to={`/capsule/${goal.id}`}>{goal.name}</Link> · manque {goal.missing.join(', ').toLowerCase()}</li>
        ))}</ul>}
      </details>}
      <Link to="/conquistas" className="mt-4 flex items-center justify-between gap-2 text-sm font-semibold text-gold-light">
        <span>Mes accomplissements <span className="font-normal text-ash">· {unlocked}/{p.conquistas.length}</span></span><Chevron className="h-4 w-4" />
      </Link>
    </section>
  )
}
