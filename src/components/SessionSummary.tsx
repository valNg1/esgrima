import type { TrainingSession } from '../types'
import { formatMinutes, type TrainingRhythm } from '../lib/rhythm'
import { reportTotals, type SessionReport } from '../lib/sessionReport'

export interface SessionSummaryData {
  session: TrainingSession
  report?: SessionReport
  rhythm: TrainingRhythm
}

const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const pl = (n: number, one: string, many: string) => `${nf(n)} ${n > 1 ? many : one}`

export default function SessionSummary({ data, onClose, onReport }: { data: SessionSummaryData; onClose: () => void; onReport: () => void }) {
  const { session, report, rhythm } = data
  const totals = report ? reportTotals(report.events) : null
  const ref = rhythm.reference
  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-3 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="bilan-titre">
      <div className="w-full max-w-md rounded-3xl border border-gold/50 bg-panel p-5 shadow-[0_0_60px_rgba(201,161,91,.25)]">
        <p id="bilan-titre" className="font-fight text-3xl text-bone">{report ? 'Compte rendu enregistré' : 'Séance enregistrée'}</p>
        <dl className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="text-[11px] uppercase tracking-[0.12em] text-ash">Durée</dt><dd className="font-display text-2xl text-bone">{session.duration_min != null ? formatMinutes(session.duration_min) : 'Durée non renseignée'}</dd></div>
          {totals && <div className="rounded-2xl border border-line bg-carbon/60 p-3"><dt className="text-[11px] uppercase tracking-[0.12em] text-ash">Faits enregistrés</dt><dd className="font-display text-2xl text-bone">{totals.events}</dd></div>}
        </dl>
        {totals?.hasOppositionSuccessCount && <p className="mt-2 text-sm text-bone">{pl(totals.oppositionSuccesses, 'réussite renseignée', 'réussites renseignées')} en opposition</p>}
        <div className="mt-3 rounded-2xl border border-line p-3 text-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash">Mon rythme d’entraînement</p>
          <p className="text-bone">Cette semaine : {formatMinutes(rhythm.current.minutes)} · {pl(rhythm.current.sessions, 'séance', 'séances')}</p>
          <p className="text-ash">{ref ? `Moyenne : ${formatMinutes(ref.minutes)} / sem. · ${nf(ref.sessions)} séance${ref.sessions > 1 ? 's' : ''} / sem.` : 'Pas encore de référence'}</p>
        </div>
        {!report && <button type="button" onClick={onReport} className="btn-primary mt-4 w-full">Raconter la séance</button>}
        <button type="button" onClick={onClose} className="gold mt-4 min-h-12 w-full rounded-2xl font-display text-lg">Terminer</button>
      </div>
    </div>
  )
}
