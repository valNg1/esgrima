import { EXPERT_SUCCESSES, expertProgress } from '../lib/expertBadges'
import { useRows } from '../hooks/useRows'
import { oppositionStats } from '../lib/opposition'
import type { SessionReport } from '../lib/sessionReport'

const LABELS = { lower: 'Grade inférieur', equal: 'Grade équivalent', higher: 'Grade supérieur', unknown: 'Grade inconnu' } as const
const rate = (successes: number, attempts: number) => `${successes} / ${attempts} · ${Math.round(100 * successes / attempts)} %`

export default function OppositionStats({ techniqueId }: { techniqueId: string }) {
  const reports = useRows<SessionReport>('sessionReports')
  if (reports.loading) return null
  const stats = oppositionStats(reports.rows.flatMap((report) => report.events), techniqueId)
  const qualified = expertProgress(reports.rows).successes.get(techniqueId) ?? 0
  return (
    <section className="mb-4 rounded-2xl border border-line bg-panel p-4" aria-label="Résultats d’opposition confirmés">
      <h3 className="font-display text-xl text-bone">Résultats d’opposition confirmés</h3>
      {reports.error ? <p className="text-sm text-ash">Données indisponibles.</p> : <>
        <p className="mt-1 text-sm text-ash">{stats.overall.counted ? rate(stats.overall.successes, stats.overall.attempts) : 'Aucun résultat avec compteurs complets.'}</p>
        <p className="mt-2 text-sm text-gold-light">{qualified >= EXPERT_SUCCESSES ? 'Badge Expert obtenu' : 'Badge Expert en cours'} · {Math.min(qualified, EXPERT_SUCCESSES)} / {EXPERT_SUCCESSES}</p>
        {stats.overall.incomplete > 0 && <p className="text-sm text-ash"><p className="mt-2 text-sm text-gold-light">{qualified >= EXPERT_SUCCESSES ? 'Badge Expert obtenu' : 'Badge Expert en cours'} · {Math.min(qualified, EXPERT_SUCCESSES)} / {EXPERT_SUCCESSES}</p>
        {stats.overall.incomplete} fait(s) sans compteurs complets, hors calcul.</p>}
        {stats.overall.counted > 0 && <dl className="mt-2 grid gap-2 sm:grid-cols-2">
          {Object.entries(LABELS).map(([key,label]) => {
            const group=stats[key as keyof typeof LABELS]
            return <div key={key} className={key==='higher'?'text-gold-light':'text-ash'}>
              <dt>{label}</dt><dd>{group.counted?rate(group.successes,group.attempts):'Aucun compteur complet'}</dd>
            </div>
          })}
        </dl>}
      </>}
    </section>
  )
}
