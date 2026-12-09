import { Link } from 'react-router-dom'
import { useProgression } from '../hooks/useProgression'
import { useRows } from '../hooks/useRows'
import { STATUS_LEVELS, fighterStatus } from '../lib/fighterStatus'
import { expertProgress } from '../lib/expertBadges'
import { formatMinutes } from '../lib/rhythm'
import type { SessionReport } from '../lib/sessionReport'
import ExpertProgress from '../components/ExpertProgress'

const hours = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 2 })

export default function ProgressionPage() {
  const personal = useProgression()
  const reports = useRows<SessionReport>('sessionReports')
  if (!personal.member) return null
  const { stripes } = expertProgress(reports.rows)
  const minutes = personal.xp.training.minutes
  const { current, next, remainingHours, remainingStripes } = fighterStatus(minutes, stripes)

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="carbon rounded-3xl border border-gold/30 p-5 sm:p-8">
        <h1 className="font-fight text-4xl text-bone sm:text-6xl">Comprendre ma progression</h1>
        <p className="mt-2 text-sm text-ash">Ton statut Esgrima repose sur tes heures personnelles et tes stripes.</p>
      </header>
      <section aria-labelledby="ou-titre" className="card border-gold/40 p-4 sm:p-6">
        <h2 id="ou-titre" className="font-display text-2xl text-bone">Où j’en suis</h2>
        {personal.loading || reports.loading ? <p>Chargement…</p> : reports.error ? <p>Progression indisponible.</p> : <>
          <p className="mt-2 font-display text-3xl text-gold-light">{current.name}</p>
          <p>{formatMinutes(minutes)} d’entraînement personnel · {stripes} stripe(s) Esgrima</p>
          {next && <p className="mt-2 text-sm text-ash">Vers {next.name} · encore {hours(remainingHours)} h et {remainingStripes} stripe(s)</p>}
        </>}
      </section>
      <ExpertProgress techniques={personal.library ?? []} />
      <section className="card p-4 sm:p-6" aria-labelledby="paliers">
        <h2 id="paliers" className="font-display text-2xl text-bone">Seuils de statut</h2>
        <p className="mt-1 text-sm text-ash">Les deux conditions doivent être atteintes. Le grade JJB déclaré reste distinct de ce statut interne.</p>
        <ul aria-label="Parcours martial" className="mt-3 grid gap-2 sm:grid-cols-3">
          {STATUS_LEVELS.map(level => <li key={level.id} className="rounded-xl border border-line p-3">
            <strong>{level.name}</strong><p className="text-sm text-ash">{hours(level.hours)} h · {level.stripes} stripe(s)</p>
          </li>)}
        </ul>
      </section>
      <nav className="flex flex-wrap gap-3">
        <Link to="/conquistas" className="btn-secondary">Mes distinctions historiques</Link>
        <Link to="/intensite" className="btn-secondary">Mon activité sportive</Link>
        <Link to="/bagage" className="btn-secondary">Mon arsenal technique</Link>
      </nav>
    </div>
  )
}
