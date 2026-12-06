import type { PersonalWeek } from '../lib/practice'
import { formatHours } from '../lib/practice'

/* Graphique vertical compact des heures personnelles, semaine la plus ancienne à gauche.
   Une semaine non renseignée est marquée d'un tiret, jamais d'une barre à zéro. */
export default function PracticeBars({ weeks }: { weeks: PersonalWeek[] }) {
  const rows = [...weeks].reverse()
  const max = Math.max(1, ...rows.map((w) => w.hours ?? 0))
  return (
    <div className="flex h-44 items-end xl:h-64 gap-[3px] sm:gap-1.5">
      {rows.map((w, i) => {
        const label = w.hours != null ? `${w.label} : ${formatHours(w.hours)}` : `${w.label} : non renseignée`
        return (
          <div key={w.weekStart} role="img" aria-label={label} title={label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            {w.hours != null ? (
              <div className="w-full max-w-8 rounded-t-md bg-gradient-to-t from-gold-dark to-gold-light" style={{ height: `${Math.max(4, (w.hours / max) * 100)}%` }} />
            ) : (
              <div aria-hidden="true" className="h-1 w-full max-w-8 rounded-full bg-line" />
            )}
            <span aria-hidden="true" className={`text-[9px] tabular-nums text-ash ${i % 4 === rows.length % 4 || i === rows.length - 1 ? '' : 'invisible'}`}>{w.label}</span>
          </div>
        )
      })}
    </div>
  )
}
