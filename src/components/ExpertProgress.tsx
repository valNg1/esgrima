import { useRows } from '../hooks/useRows'
import { BADGES_PER_STRIPE, expertProgress } from '../lib/expertBadges'
import type { SessionReport } from '../lib/sessionReport'

export default function ExpertProgress() {
  const reports = useRows<SessionReport>('sessionReports')
  if (reports.loading) return null
  const { badgeIds, stripes, towardStripe } = expertProgress(reports.rows)
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="font-display text-2xl text-bone">Badges Expert et stripes</h2>
      {reports.error ? <p className="text-sm text-ash">Données indisponibles.</p> : <>
        <p className="mt-2 text-gold-light">{badgeIds.length} badge(s) Expert · {stripes} stripe(s) Esgrima</p>
        <p className="text-sm text-ash">{towardStripe} / {BADGES_PER_STRIPE} badges vers la prochaine stripe.</p>
      </>}
      <p className="mt-2 text-sm text-ash">Un badge par technique après 10 réussites confirmées en opposition contre un grade équivalent ou supérieur. Une stripe Esgrima tous les cinq badges. Tes anciennes distinctions restent dans ton historique.</p>
    </section>
  )
}
