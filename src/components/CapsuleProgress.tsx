import type { Experience } from '../types'
import { contextLabel, recentExperiences } from '../lib/experiences'
import { experienceDisplay } from '../lib/ratings'
import { formatDateFr } from '../lib/dates'
import StarRating from './StarRating'

export default function CapsuleProgress({ experiences }: { experiences: Experience[] }) {
  if (!experiences.length) return (
    <div className="rounded-2xl bg-white p-5 text-center ring-1 ring-sand-dark">
      <p className="text-3xl" aria-hidden="true">🌱</p>
      <p className="mt-1 text-sm text-stone-600">Aucune expérience consignée pour l'instant. Une étoile dans « Expériences » suffit pour commencer.</p>
    </div>
  )
  const list = recentExperiences(experiences, 100)
  const sessions = new Set(experiences.map((e) => e.session_id).filter(Boolean)).size
  const dates = experiences.map((e) => e.experienced_on).sort()
  const lastHard = list.find((e) => e.feeling === 'difficulte')
  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-brand-green p-4 text-white">
        <p className="font-display text-2xl">{experiences.length} expérience{experiences.length > 1 ? 's' : ''}</p>
        <p className="text-sm text-white/80">Du {formatDateFr(dates[0])} au {formatDateFr(dates.at(-1))} · {sessions} séance{sessions > 1 ? 's' : ''}</p>
      </section>
      {lastHard && (
        <section className="rounded-2xl bg-brand-blue/5 p-4 ring-1 ring-brand-blue/20">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-blue">Dernière difficulté · {formatDateFr(lastHard.experienced_on)}</p>
          <p className="mt-1 text-sm">{lastHard.comment || `${contextLabel(lastHard.context)} — sans commentaire`}</p>
        </section>
      )}
      <ul className="space-y-2">
        {list.map((e) => {
          const d = experienceDisplay(e)
          return (
            <li key={e.id} className="rounded-2xl bg-white p-3 ring-1 ring-sand-dark">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-stone-500">{formatDateFr(e.experienced_on)} · {contextLabel(e.context)}</span>
                {d.kind === 'stars' ? <StarRating value={d.stars} readOnly size="sm" label={d.label} /> : <span className="rounded-full bg-sand px-2 py-0.5 text-xs">{d.symbol} {d.label}</span>}
              </div>
              {e.comment && <p className="mt-1 text-sm text-stone-800">{e.comment}</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
