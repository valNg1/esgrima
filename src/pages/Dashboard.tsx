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
import type { ActionItem, GiftEvent, Experience, Lesson, Season, SeasonEvent, Technique, TrainingSession, WeeklyVolume } from '../types'
import StarRating from '../components/StarRating'
import Visual from '../components/Visual'
import { Chevron, IconTarget } from '../components/Icons'
import { visualUrl } from '../lib/visuals'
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
  const gifts = useRows<GiftEvent>('giftEvents')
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

  const totalHours = weeks.reduce((sum, w) => sum + (w.hours ?? 0), 0)
  const unopened = gifts.rows.filter((g) => g.gift_id && !g.opened_at).length
  const first = member.display_name ? `, ${member.display_name}` : ''

  return (
    <div className="space-y-4">
      <Visual src={visualUrl('home-hero')} alt="Pratiquants de Jiu-Jitsu brésilien" className="-mx-4 -mt-4 h-[19rem] sm:mx-0 sm:mt-0 sm:rounded-3xl">
        <div className="flex h-full flex-col justify-end px-5 pb-6">
          <p className="text-sm text-ash">{formatDateFr(today)} · Olá{first} 👋</p>
          <h1 className="font-fight mt-2 text-[2.6rem] text-bone sm:text-5xl">Sur le tatami,<br />chaque détail<br />compte.</h1>
          <span className="brush mt-1 block h-3 w-40" aria-hidden="true" />
        </div>
      </Visual>

      {toReview[0] ? (
        <Link to="/chief-of-staff" aria-label={`À réviser : ${toReview[0].technique.name}`} className="flex items-center gap-4 rounded-2xl border border-blood/60 bg-gradient-to-r from-blood/25 to-panel p-4 transition active:scale-[0.99]">
          <span className="text-red-500"><IconTarget /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-ash">À réviser{toReview.length > 1 ? ` · ${toReview.length} suggestions` : ''}</span>
            <span className="block font-display text-xl text-bone">{toReview[0].technique.name}</span>
            <span className="block truncate text-xs text-ash">{toReview[0].reason}</span>
          </span>
          <Chevron className="h-5 w-5 text-ash" />
        </Link>
      ) : briefing.priorities[0] && (
        <Link to={briefing.priorities[0].to} className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-4">
          <span className="min-w-0 flex-1"><span className="block text-sm text-ash">À faire</span><span className="font-medium text-bone">{briefing.priorities[0].title}</span></span>
          <Chevron className="h-5 w-5 text-ash" />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link to="/journal" className="gold flex min-h-16 items-center justify-center gap-2 rounded-2xl px-3 text-center font-display text-lg leading-tight">⭐ Évaluer ma séance</Link>
        <Link to="/bibliotheque" className="flex min-h-16 flex-col justify-center rounded-2xl border border-line bg-panel px-4">
          <span className="font-display text-lg leading-tight text-bone">Ouvrir mes capsules</span>
          <span className="text-xs text-ash">{myTech.length} techniques</span>
        </Link>
      </div>

      <Link to="/planning" className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-4">
        <span className="text-gold" aria-hidden="true"><svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></svg></span>
        <span className="flex-1"><span className="block font-display text-lg text-bone">Planning du club</span><span className="text-xs text-ash">Infinity Combat · horaires officiels</span></span>
        <Chevron className="h-5 w-5 text-ash" />
      </Link>

      {unopened > 0 && (
        <Link to="/presentes" className="flex items-center gap-3 rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/15 to-panel p-4">
          <span className="gift-idle text-3xl" aria-hidden="true">🎁</span>
          <span className="flex-1"><span className="block font-display text-lg text-gold-light">{unopened} cadeau{unopened > 1 ? 'x' : ''} à ouvrir</span><span className="text-xs text-ash">Um presente pra você</span></span>
          <Chevron className="h-5 w-5 text-gold" />
        </Link>
      )}

      <section className="card p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display text-xl text-bone">Activité du club</h2>
            <p className="text-xs text-ash">Cette saison · heures par semaine · <span className="inline-block h-2 w-2 rounded-sm bg-brand-yellow align-middle" /> capsules créées</p>
          </div>
          <p className="font-fight not-italic text-4xl text-gold">{totalHours.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}<span className="ml-1 text-xl">h</span></p>
        </div>
        {canManage(member.role) && <p className="mb-2 text-xs text-ash">Touche les heures pour les saisir.</p>}
        <div className="max-h-[22rem] overflow-y-auto pr-1">
          <WeeklyActivityChart rows={weeks} onSaveHours={canManage(member.role) ? async (w, h) => { await saveWeeklyHours(w, h); await volumes.reload() } : undefined} />
        </div>
      </section>

      <section className="card p-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl text-bone">Mes évaluations</h2>
          {myExp.length > 0 && <span className="text-xs text-ash">{myExp.length} au total</span>}
        </div>
        {lastRated.length ? (
          <ul className="divide-y divide-line">
            {lastRated.map((e) => {
              const d = experienceDisplay(e)
              return (
                <li key={e.id}>
                  <Link to={`/capsule/${e.technique_id}`} className="flex items-center gap-3 py-3 active:bg-coal">
                    <span className="text-lg" aria-hidden="true">{CONTEXT_ICON[e.context]}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-bone">{names.get(e.technique_id) ?? 'Technique'}</span>
                      <span className="text-xs text-ash">{contextLabel(e.context)} · {formatDateFr(e.experienced_on)}</span>
                    </span>
                    {d.kind === 'stars' ? <StarRating value={d.stars} readOnly size="sm" label={d.label} /> : <span className="rounded-full bg-coal px-2 py-0.5 text-xs">{d.symbol} {d.label}</span>}
                  </Link>
                </li>
              )
            })}
          </ul>
        ) : <p className="py-2 text-sm text-ash">Ouvre une capsule et touche une étoile pour noter ta pratique.</p>}
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Link to="/saison" className="card p-3 text-sm">
          <span className="block text-xs text-ash">Saison</span>
          <span className="text-bone">{season ? `${seasonProgress(season, today)} % écoulés` : 'À configurer'}</span>
          {next && <span className="block truncate text-xs text-ash">{next.title} · {formatDateFr(next.event_date)}</span>}
        </Link>
        <Link to={canManage(member.role) ? '/cours' : '/journal'} className="card p-3 text-sm">
          <span className="block text-xs text-ash">{canManage(member.role) ? 'Prochain cours' : 'Journal'}</span>
          <span className="text-bone">{canManage(member.role) ? (nextLesson ? `${nextLesson.title} · ${formatDateFr(nextLesson.planned_date)}` : 'Aucun planifié') : 'Mes séances'}</span>
        </Link>
      </div>
    </div>
  )
}
