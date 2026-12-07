import type { TrainingSession } from '../types'
import type { RankState } from '../lib/rank'
import { formatMinutes, type TrainingRhythm } from '../lib/rhythm'

/* Revue PO 07/12/2026 : bilan immédiat, affiché uniquement après la persistance effective de la séance.
 * Les points sont la différence réelle du capital (moteur ARB-01), jamais une estimation. */
export interface SessionSummaryData {
  session: TrainingSession
  gained: number
  acquired: number
  consolidations: number
  rank: RankState
  rhythm: TrainingRhythm
}

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const pl = (n: number, one: string, many: string) => `${nf(n)} ${n > 1 ? many : one}`

export default function SessionSummary({ data, onClose }: { data: SessionSummaryData; onClose: () => void }) {
  const { session, gained, acquired, consolidations, rank, rhythm } = data
  const ref = rhythm.reference
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="bilan-titre">
      <div className="w-full max-w-md rounded-3xl border border-gold/50 bg-panel p-5 shadow-[0_0_60px_rgba(201,161,91,.25)]">
        <p id="bilan-titre" className="font-fight text-3xl text-bone">Séance enregistrée ✓</p>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="text-[11px] uppercase tracking-[0.12em] text-ash">Durée</dt><dd className="font-display text-2xl text-bone">{session.duration_min ? formatMinutes(session.duration_min) : 'Durée non renseignée'}</dd></div>
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="text-[11px] uppercase tracking-[0.12em] text-ash">Points gagnés</dt><dd className="font-display text-2xl text-gold-light">+{pl(gained, 'point', 'points')}</dd></div>
        </dl>
        {(acquired > 0 || consolidations > 0) && (
          <p className="mt-2 text-sm text-bone">{[acquired > 0 && pl(acquired, 'technique acquise', 'techniques acquises'), consolidations > 0 && pl(consolidations, 'consolidation réussie', 'consolidations réussies')].filter(Boolean).join(' · ')}</p>
        )}
        <div className="mt-3 rounded-2xl border border-line p-3 text-sm">
          <p className="text-bone"><strong className="font-display text-lg">{rank.label}</strong> · {nf(rank.xp)} points</p>
          {rank.next && <p className="text-ash">Encore {pl(rank.remaining, 'point', 'points')} avant {rank.next.label}</p>}
        </div>
        <div className="mt-3 rounded-2xl border border-line p-3 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash">Mon rythme d’entraînement</p>
          <p className="text-bone">Cette semaine : {formatMinutes(rhythm.current.minutes)} · {pl(rhythm.current.sessions, 'séance', 'séances')}</p>
          <p className="text-ash">{ref ? `Moyenne : ${formatMinutes(ref.minutes)} / sem. · ${nf(ref.sessions)} séance${ref.sessions > 1 ? 's' : ''} / sem.` : 'Pas encore de référence'}</p>
        </div>
        <button type="button" onClick={onClose} className="gold mt-4 min-h-12 w-full rounded-2xl font-display text-lg">Terminer</button>
      </div>
    </div>
  )
}
