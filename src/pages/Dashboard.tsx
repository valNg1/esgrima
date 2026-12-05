import { reviewPlan } from '../lib/review'
import { useStaffIds } from '../hooks/useStaffIds'
import { collectiveVolumes, libraryTechniques } from '../lib/sharing'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { buildBriefing } from '../lib/chiefOfStaff'
import { currentSeason, seasonProgress, upcomingEvents } from '../lib/season'
import { formatDateFr, todayIso } from '../lib/dates'
import { canManage } from '../lib/roles'
import { contextLabel, recentExperiences } from '../lib/experiences'
import { experienceDisplay } from '../lib/ratings'
import { buildWeeklyActivity } from '../lib/weeklyActivity'
import { saveWeeklyHours } from '../lib/api'
import type { ActionItem, Experience, Lesson, Season, SeasonEvent, Technique, TrainingSession, WeeklyVolume } from '../types'
import StarRating from '../components/StarRating'
import WeeklyActivityChart from '../components/WeeklyActivityChart'

const CONTEXT_ICON: Record<Experience['context'], string> = { cours: '🥋', drill: '🔁', randori: '🤼', competition: '🏆' }

export default function Dashboard() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const lessons = useRows<Lesson>('lessons', 'planned_date')
  const seasons = useRows<Season>('seasons', 'start_date', false)
  const events = useRows<SeasonEvent>('events', 'event_date')
  const actions = useRows<ActionItem>('actions')
  const experiences = useRows<Experience>('experiences')
  const volumes = useRows<WeeklyVolume>('weeklyVolume')
  const staff = useStaffIds()
  if (!member) return null

  const mine = <T extends { owner_id: string }>(r: T[]) => r.filter((x) => x.owner_id === member.user_id)
  const myTech = libraryTechniques(techniques.rows, member.user_id, staff)
  const myExp = mine(experiences.rows)
  const names = new Map(myTech.map((t) => [t.id, t.name]))
  const briefing = buildBriefing({ today, role: member.role, me: member.user_id, techniques: myTech, sessions: mine(sessions.rows), lessons: lessons.rows, events: mine(events.rows), actions: mine(actions.rows) })
  const season = currentSeason(mine(seasons.rows), today)
  const next = upcomingEvents(mine(events.rows), today, 1)[0]
  const nextLesson = canManage(member.role) ? lessons.rows.find((l) => l.planned_date && l.planned_date >= today && l.status !== 'annule') : undefined
  const weeks = buildWeeklyActivity({ today, volumes: collectiveVolumes(volumes.rows, staff), techniques: myTech })
  const lastRated = recentExperiences(myExp, 6)
  const toReview = reviewPlan({ techniques: myTech, experiences: experiences.rows, me: member.user_id, today, limit: 3 })

  return (
    <div className="space-y-5">
      <header>
        <p className="text-sm text-stone-500">{formatDateFr(today)}</p>
        <h1 className="font-display text-3xl text-brand-green">Olá{member.display_name ? `, ${member.display_name}` : ''} 👋</h1>
      </header>

      <Link to="/bibliotheque" className="relative flex items-center justify-between overflow-hidden rounded-3xl bg-brand-green p-5 text-white shadow-sm active:scale-[0.99]">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
        <div className="relative">
          <p className="font-display text-xl">Ouvrir mes capsules</p>
          <p className="text-sm text-white/75">{myTech.length} techniques · note ta dernière pratique en un geste</p>
        </div>
        <span className="relative text-3xl" aria-hidden="true">⭐</span>
      </Link>

      <section className="rounded-3xl bg-white p-4 ring-1 ring-sand-dark">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">Mes évaluations</h2>
          {myExp.length > 0 && <span className="text-xs text-stone-400">{myExp.length} au total</span>}
        </div>
        {lastRated.length ? (
          <ul className="divide-y divide-sand">
            {lastRated.map((e) => {
              const d = experienceDisplay(e)
              return (
                <li key={e.id}>
                  <Link to={`/capsule/${e.technique_id}`} className="flex items-center gap-3 py-2.5 active:bg-sand">
                    <span className="text-lg" aria-hidden="true">{CONTEXT_ICON[e.context]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{names.get(e.technique_id) ?? 'Technique'}</span>
                      <span className="text-xs text-stone-500">{contextLabel(e.context)} · {formatDateFr(e.experienced_on)}</span>
                    </span>
                    {d.kind === 'stars' ? <StarRating value={d.stars} readOnly size="sm" label={d.label} /> : <span className="rounded-full bg-sand px-2 py-0.5 text-xs">{d.symbol} {d.label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : <p className="py-2 text-sm text-stone-500">Ouvre une capsule et touche une étoile pour noter ta pratique.</p>}
      </section>

      <section className="rounded-3xl bg-white p-4 ring-1 ring-sand-dark">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">Activité du club</h2>
            <p className="text-xs text-stone-400">Heures par semaine · <span className="inline-block h-2 w-2 rounded-sm bg-brand-yellow align-middle" /> capsules créées</p>
          </div>
          {canManage(member.role) && <span className="text-xs text-stone-400">touche les heures pour les saisir</span>}
        </div>
        <div className="max-h-[22rem] overflow-y-auto pr-1">
          <WeeklyActivityChart rows={weeks} onSaveHours={canManage(member.role) ? async (w, h) => { await saveWeeklyHours(w, h); await volumes.reload() } : undefined} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {toReview[0] ? (
          <Link to="/chief-of-staff" aria-label={`À réviser : ${toReview[0].technique.name}`} className="col-span-2 rounded-2xl bg-brand-yellow/25 p-3 text-sm ring-1 ring-brand-yellow/50">
            <span className="block text-xs text-stone-600">À réviser{toReview.length > 1 ? ` · ${toReview.length} suggestions` : ''}</span>
            <span className="font-medium">{toReview[0].technique.name}</span> <span className="text-xs text-stone-500">· {toReview[0].reason}</span>
          </Link>
        ) : briefing.priorities[0] && (
          <Link to={briefing.priorities[0].to} className="col-span-2 rounded-2xl bg-brand-yellow/25 p-3 text-sm ring-1 ring-brand-yellow/50">
            <span className="block text-xs text-stone-600">À faire</span>{briefing.priorities[0].title}
          </Link>
        )}
        <Link to="/saison" className="rounded-2xl bg-white p-3 text-sm ring-1 ring-sand-dark">
          <span className="block text-xs text-stone-500">Saison</span>
          {season ? `${seasonProgress(season, today)} % écoulés` : 'À configurer'}
          {next && <span className="block truncate text-xs text-stone-500">{next.title} · {formatDateFr(next.event_date)}</span>}
        </Link>
        <Link to={canManage(member.role) ? '/cours' : '/journal'} className="rounded-2xl bg-white p-3 text-sm ring-1 ring-sand-dark">
          <span className="block text-xs text-stone-500">{canManage(member.role) ? 'Prochain cours' : 'Journal'}</span>
          {canManage(member.role) ? (nextLesson ? `${nextLesson.title} · ${formatDateFr(nextLesson.planned_date)}` : 'Aucun planifié') : 'Mes séances'}
        </Link>
      </div>
    </div>
  )
}
