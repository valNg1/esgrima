import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { journalStats } from '../lib/journal'
import { buildBriefing } from '../lib/chiefOfStaff'
import { currentSeason, seasonProgress, upcomingEvents } from '../lib/season'
import { formatDateFr, todayIso } from '../lib/dates'
import { canManage } from '../lib/roles'
import type { ActionItem, Experience, Lesson, Season, SeasonEvent, Technique, TrainingSession } from '../types'
import { contextLabel, feeling, recentExperiences } from '../lib/experiences'
import { Badge, Card, CardTitle, Empty, PageHeader, Stat } from '../components/ui'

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
  if (!member) return null

  const mine = <T extends { owner_id: string }>(r: T[]) => r.filter((x) => x.owner_id === member.user_id)
  const myTech = mine(techniques.rows)
  const mySessions = mine(sessions.rows)
  const stats = journalStats(mySessions, today)
  const briefing = buildBriefing({ today, role: member.role, techniques: myTech, sessions: mySessions, lessons: lessons.rows, events: mine(events.rows), actions: mine(actions.rows) })
  const season = currentSeason(mine(seasons.rows), today)
  const next = upcomingEvents(mine(events.rows), today, 3)
  const nextLesson = lessons.rows.filter((l) => l.planned_date && l.planned_date >= today && l.status !== 'annule')[0]
  const max = Math.max(1, ...stats.weekly.map((w) => w.count))
  const myExp = mine(experiences.rows)
  const names = new Map(myTech.map((t) => [t.id, t.name]))
  const expItem = (e: Experience) => (
    <li key={e.id}>
      <Link to={`/capsule/${e.technique_id}`} className="block rounded-xl p-2 hover:bg-sand">
        <span className="text-xs text-stone-500">{formatDateFr(e.experienced_on)} · {contextLabel(e.context)} · {feeling(e.feeling).symbol} {feeling(e.feeling).label}</span>
        <span className="block font-medium">{names.get(e.technique_id) ?? 'Technique'}</span>
        {e.comment && <span className="block truncate text-sm text-stone-600">{e.comment}</span>}
      </Link>
    </li>
  )

  return (
    <>
      <PageHeader title={`Bonjour${member.display_name ? `, ${member.display_name}` : ''}`} subtitle={briefing.headline} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="Techniques" value={myTech.length} hint={`${myTech.filter((t) => t.uncertain).length} à valider`} />
        <Stat label="Séances · 30 j" value={stats.last30} hint={`${stats.total} au total`} />
        <Stat label="Tapis" value={`${Math.round(stats.minutes / 60)} h`} hint={stats.avgIntensity ? `intensité moy. ${stats.avgIntensity}/5` : undefined} />
        <Stat label="Régularité" value={`${stats.streakWeeks} sem.`} hint="semaines consécutives" />
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">Dernières expériences</h2>
          {myExp.length ? <ul>{recentExperiences(myExp, 4).map(expItem)}</ul> : <p className="text-sm text-stone-500">Ouvre une capsule depuis la <Link className="underline" to="/bibliotheque">bibliothèque</Link> et consigne ta première expérience.</p>}
        </section>
        <section className="rounded-2xl border border-stone-200 bg-white p-4">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-blue">Difficultés récentes</h2>
          {recentExperiences(myExp, 4, true).length ? <ul>{recentExperiences(myExp, 4, true).map(expItem)}</ul> : <p className="text-sm text-stone-500">Aucune difficulté consignée.</p>}
        </section>
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle>Séances par semaine (8 semaines)</CardTitle>
          <div className="flex h-32 items-end gap-2" role="img" aria-label="Histogramme des séances hebdomadaires">
            {stats.weekly.map((w) => (
              <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-xs text-stone-500">{w.count || ''}</span>
                <div className="w-full rounded-t bg-[var(--color-season,#0B5D3B)]" style={{ height: `${(w.count / max) * 96}px`, minHeight: w.count ? 4 : 1, opacity: w.count ? 1 : 0.15 }} />
                <span className="text-[10px] text-stone-400">{w.week.slice(5).split('-').reverse().join('/')}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle>Priorités</CardTitle>
          {briefing.priorities.length ? (
            <ul className="space-y-2">
              {briefing.priorities.slice(0, 4).map((p, i) => (
                <li key={i}><Link to={p.to} className="block rounded-lg p-2 hover:bg-stone-50"><Badge tone={p.level === 'haute' ? 'warn' : 'neutral'}>{p.level}</Badge> <span className="text-sm">{p.title}</span></Link></li>
              ))}
            </ul>
          ) : <p className="text-sm text-stone-500">Aucune alerte.</p>}
          <Link to="/chief-of-staff" className="mt-3 inline-block text-sm text-accent underline">Ouvrir le Chief of Staff</Link>
        </Card>
        <Card>
          <CardTitle>Saison</CardTitle>
          {season ? (
            <>
              <p className="font-medium">{season.label}</p>
              <div className="mt-2 h-2 rounded bg-stone-100"><div className="h-2 rounded bg-accent" style={{ width: `${seasonProgress(season, today)}%` }} /></div>
              <p className="mt-1 text-xs text-stone-500">{seasonProgress(season, today)} % écoulés</p>
            </>
          ) : <Empty><Link className="underline" to="/saison">Créer la saison</Link></Empty>}
          {next.length > 0 && <ul className="mt-3 space-y-1 text-sm">{next.map((e) => <li key={e.id}>{formatDateFr(e.event_date)} · {e.title}</li>)}</ul>}
        </Card>
        <Card>
          <CardTitle>{canManage(member.role) ? 'Prochain cours' : 'Cours publiés'}</CardTitle>
          {nextLesson ? <p className="text-sm"><span className="font-medium">{nextLesson.title}</span><br />{formatDateFr(nextLesson.planned_date)}</p> : <p className="text-sm text-stone-500">Aucun cours planifié.</p>}
          <Link to="/cours" className="mt-3 inline-block text-sm text-accent underline">Voir les cours</Link>
        </Card>
        <Card>
          <CardTitle>Dernière séance</CardTitle>
          <p className="text-sm">{stats.lastSessionDate ? formatDateFr(stats.lastSessionDate) : 'Aucune séance consignée.'}</p>
          <Link to="/journal" className="mt-3 inline-block text-sm text-accent underline">Consigner une séance</Link>
        </Card>
      </div>
    </>
  )
}
