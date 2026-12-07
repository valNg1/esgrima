import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useStaffIds } from '../hooks/useStaffIds'
import { useSession } from '../lib/session'
import { todayIso } from '../lib/dates'
import { currentSeason } from '../lib/season'
import { canManage } from '../lib/roles'
import { collectiveVolumes, libraryTechniques } from '../lib/sharing'
import { buildWeeklyActivity } from '../lib/weeklyActivity'
import { saveWeeklyHours } from '../lib/api'
import { formatHours, intensitySummary } from '../lib/practice'
import { INTENSITY_LEVELS, PERSONA_CONFIG } from '../lib/personas'
import type { Season, Technique, TrainingSession, WeeklyVolume } from '../types'
import PersonaAvatar from '../components/PersonaAvatar'
import PracticeBars from '../components/PracticeBars'
import WeeklyActivityChart from '../components/WeeklyActivityChart'
import GarraCard from '../components/GarraCard'
import { useProgression } from '../hooks/useProgression'

export default function IntensityPage() {
  const { member } = useSession()
  const today = todayIso()
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const seasons = useRows<Season>('seasons', 'start_date', false)
  const volumes = useRows<WeeklyVolume>('weeklyVolume')
  const techniques = useRows<Technique>('techniques')
  const staff = useStaffIds()
  const progression = useProgression()
  if (!member) return null
  const me = member.user_id
  const season = currentSeason(seasons.rows.filter((s) => s.owner_id === me), today)
  const s = intensitySummary({ sessions: sessions.rows, me, today, seasonStart: season?.start_date })
  const club = buildWeeklyActivity({ today, volumes: collectiveVolumes(volumes.rows, staff), techniques: libraryTechniques(techniques.rows, me, staff) })
  const manage = canManage(member.role)
  const bestRank = s.best ? INTENSITY_LEVELS.indexOf(s.best) : -1

  return (
    <div className="space-y-5">
      <header className="carbon flex flex-col gap-4 rounded-3xl border border-line p-5 sm:flex-row sm:items-center lg:p-7">
        <PersonaAvatar level={s.persona} className="h-28 w-28 shrink-0 self-center sm:self-auto lg:h-36 lg:w-36" />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Mon activité sportive</p>
          <h1 className="font-fight mt-1 break-words text-[2.5rem] text-bone sm:text-5xl">{s.persona?.name ?? 'Non renseigné'}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ash">{s.persona ? s.persona.description : `Ton profil apparaît dès ${PERSONA_CONFIG.minWeeksForAverage} semaines renseignées sur les ${PERSONA_CONFIG.averageWindowWeeks} dernières.`}</p>
        </div>
        <Link to="/journal?nouvelle=1" className="gold flex min-h-12 items-center justify-center rounded-2xl px-5 font-display text-lg">+ Ajouter une séance</Link>
      </header>

      {/* Sprint 1 UX 2.0 : « Mon engagement » (ex-Garra) rattaché à Entraînement, composant existant réutilisé. */}
      <GarraCard garra={progression.garra} settings={progression.settings} onChange={progression.setSettings} />

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Cette semaine', s.week.hours != null ? formatHours(s.week.hours) : 'Non renseignée', s.week.level?.name ?? ''],
          ['Moyenne 4 semaines', s.average.hours != null ? formatHours(s.average.hours) : 'Insuffisant', `${s.average.weeks} sem. renseignée${s.average.weeks > 1 ? 's' : ''}`],
          ['Cumul saison', formatHours(s.season.hours), `${s.season.weeks} sem. renseignée${s.season.weeks > 1 ? 's' : ''}`],
        ].map(([label, value, hint]) => (
          <div key={label} className="card p-3 sm:p-4">
            <p className="text-[10px] uppercase tracking-[0.15em] text-ash sm:text-xs">{label}</p>
            <p className="mt-1 font-display text-2xl text-bone sm:text-3xl">{value}</p>
            {hint && <p className="text-xs text-ash">{hint}</p>}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] xl:items-start">
        <section className="card p-4 sm:p-5">
          <h2 className="font-display text-xl text-bone">Mes heures</h2>
          <p className="mb-4 text-xs text-ash">Séances que tu as renseignées ou confirmées · cette saison · « — » = semaine non renseignée</p>
          <PracticeBars weeks={s.weeks} />
        </section>

        <section className="card p-4 sm:p-5">
          <h2 className="font-display text-xl text-bone">Niveaux d’activité</h2>
          <ul aria-label="Niveaux d’intensité" className="mt-3 space-y-2">
            {INTENSITY_LEVELS.map((l, i) => {
              const next = INTENSITY_LEVELS[i + 1]
              const current = s.persona?.id === l.id
              return (
                <li key={l.id} aria-current={current ? 'true' : undefined} className={`flex items-center gap-3 rounded-2xl border p-2.5 ${current ? 'border-gold/70 bg-gold/10' : 'border-line bg-coal/60'}`}>
                  <PersonaAvatar level={l} className={`h-12 w-12 shrink-0 ${i > bestRank && !current ? 'opacity-40 grayscale' : ''}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-display text-lg leading-tight text-bone">{l.name}</span>
                    <span className="text-xs text-ash">{next ? `${l.min ? `${l.min} à moins de ` : 'moins de '}${next.min} h / semaine` : `${l.min} h et plus / semaine`}</span>
                  </span>
                  {i <= bestRank && <span className="text-xs text-gold-light">{current ? 'Actuel' : 'Atteint'}</span>}
                </li>
              )
            })}
          </ul>
          <p className="mt-3 text-xs text-ash">Ces niveaux sont propres à ESGRIMA et ne correspondent pas aux ceintures officielles du JJB. Ils ne classent personne : plus n’est pas toujours mieux, la récupération fait partie de la progression.</p>
        </section>
      </div>

      <section className="card p-4 sm:p-5">
        <h2 className="font-display text-xl text-bone">Volume collectif du club</h2>
        <p className="mb-3 text-xs text-ash">Heures d’entraînement proposées par le club, saisies par l’équipe. Elles ne sont pas comptées dans tes heures personnelles. <span className="inline-block h-2 w-2 rounded-sm bg-brand-yellow align-middle" /> techniques ajoutées.</p>
        {manage && <p className="mb-2 text-xs text-ash">Touche les heures pour les saisir.</p>}
        <WeeklyActivityChart className="grid gap-2 xl:grid-cols-2 xl:gap-x-12" rows={club} onSaveHours={manage ? async (w, h) => { await saveWeeklyHours(w, h); await volumes.reload() } : undefined} />
      </section>
    </div>
  )
}
