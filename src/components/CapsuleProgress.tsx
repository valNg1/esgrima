import type { Experience } from '../types'
import { contextLabel, feeling, progressSummary, recentExperiences } from '../lib/experiences'
import { formatDateFr } from '../lib/dates'

const TONE = { reussi: 'bg-brand-green text-white', partiel: 'bg-brand-yellow text-ink', difficulte: 'bg-brand-blue text-white' } as const

export default function CapsuleProgress({ experiences }: { experiences: Experience[] }) {
  if (!experiences.length) return <p className="rounded-xl bg-sand p-4 text-sm text-stone-600">Aucune expérience consignée pour cette technique. Ajoute la première dans l'onglet Expériences.</p>
  const s = progressSummary(experiences)
  const list = recentExperiences(experiences, 100)
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-brand-green p-4 text-white">
        <p className="font-display text-2xl">{s.total} expérience{s.total > 1 ? 's' : ''}</p>
        <p className="text-sm text-white/80">Du {formatDateFr(s.firstDate)} au {formatDateFr(s.lastDate)} · {s.sessions} séance{s.sessions > 1 ? 's' : ''}</p>
        <div className="mt-3 flex gap-2 text-sm">
          <span className="rounded-full bg-white/15 px-3 py-1">✓ {s.reussi} réussi{s.reussi > 1 ? 's' : ''}</span>
          <span className="rounded-full bg-white/15 px-3 py-1">≈ {s.partiel} en partie</span>
          <span className="rounded-full bg-white/15 px-3 py-1">! {s.difficulte} difficulté{s.difficulte > 1 ? 's' : ''}</span>
        </div>
      </section>
      {s.lastDifficulty && (
        <section className="rounded-2xl border border-brand-blue/30 bg-brand-blue/5 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">Dernière difficulté · {formatDateFr(s.lastDifficulty.experienced_on)}</p>
          <p className="mt-1 text-sm">{s.lastDifficulty.comment || `${contextLabel(s.lastDifficulty.context)} — sans commentaire`}</p>
        </section>
      )}
      <ol className="relative space-y-3 border-l-2 border-sand-dark pl-4">
        {list.map((e) => (
          <li key={e.id} className="relative">
            <span className={`absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full text-[9px] ${TONE[e.feeling]}`} aria-hidden="true">{feeling(e.feeling).symbol}</span>
            <p className="text-xs text-stone-500">{formatDateFr(e.experienced_on)} · {contextLabel(e.context)} · {feeling(e.feeling).label}</p>
            {e.comment && <p className="text-sm text-stone-800">{e.comment}</p>}
          </li>
        ))}
      </ol>
    </div>
  )
}
