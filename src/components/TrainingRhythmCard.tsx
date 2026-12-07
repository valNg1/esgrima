import { formatMinutes, type TrainingRhythm, type WeekFigures } from '../lib/rhythm'

/* Revue PO 07/12/2026 : « Mon rythme d'entraînement » — repères personnels calculés automatiquement,
 * sans objectif à saisir ni jauge. La semaine en cours est partielle : aucune comparaison présentée comme une baisse. */
const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const shortDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' })

const ITEMS: [keyof WeekFigures, string, (v: number) => string][] = [
  ['minutes', 'Volume', formatMinutes],
  ['sessions', 'Séances', nf],
  ['acquired', 'Techniques acquises', nf],
  ['consolidations', 'Consolidations réussies', nf],
]

export default function TrainingRhythmCard({ rhythm }: { rhythm: TrainingRhythm }) {
  const { current, reference } = rhythm
  const period = reference
    ? reference.weeks === 1
      ? `Moyenne de la seule semaine complète disponible (${shortDate(reference.from)} – ${shortDate(reference.to)})`
      : `Moyenne des ${reference.weeks} semaines complètes précédentes (${shortDate(reference.from)} – ${shortDate(reference.to)})`
    : null
  return (
    <section aria-labelledby="rythme-titre" className="carbon self-start rounded-3xl border border-line p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="rythme-titre" className="font-fight text-3xl text-bone sm:text-4xl">Mon rythme d’entraînement</h2>
        <p className="text-xs text-ash">Semaine en cours · jour {current.daysElapsed} sur 7</p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        {ITEMS.map(([key, label, fmt]) => (
          <li key={key} className="rounded-2xl border border-line bg-panel/70 px-3 py-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ash">{label}</p>
            <p className="mt-0.5 font-display text-2xl leading-tight text-bone">{fmt(current[key])}</p>
            {reference && <p className="text-xs text-gold-light">Moyenne {fmt(reference[key])} / sem.</p>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-ash">{period ?? 'Pas encore de référence'}{period ? ' — un repère personnel, à titre indicatif.' : ''}</p>
    </section>
  )
}
