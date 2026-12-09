import { useStaffIds } from '../hooks/useStaffIds'
import { libraryTechniques } from '../lib/sharing'
import { reviewPlan } from '../lib/review'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { buildBriefing } from '../lib/chiefOfStaff'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { formatDateFr, todayIso } from '../lib/dates'
import type { ActionItem, Experience, Lesson, SeasonEvent, Technique, TrainingSession } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText } from '../components/ui'
import Visual from '../components/Visual'
import { Chevron } from '../components/Icons'
import { familyVisual } from '../lib/visuals'
import { useProgression } from '../hooks/useProgression'
import MissionList from '../components/MissionList'

export default function ChiefOfStaff() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions')
  const lessons = useRows<Lesson>('lessons')
  const events = useRows<SeasonEvent>('events')
  const experiences = useRows<Experience>('experiences')
  const staff = useStaffIds()
  const actions = useRows<ActionItem>('actions', 'created_at', false)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const progression = useProgression()
  if (!member) return null
  const mine = <T extends { owner_id: string }>(r: T[]) => r.filter((x) => x.owner_id === member.user_id)
  const myActions = mine(actions.rows)
  const plan = reviewPlan({ techniques: libraryTechniques(techniques.rows, member.user_id, staff), experiences: experiences.rows, me: member.user_id, today })
  const b = buildBriefing({ today, role: member.role, me: member.user_id, techniques: libraryTechniques(techniques.rows, member.user_id, staff), sessions: mine(sessions.rows), lessons: lessons.rows, events: mine(events.rows), actions: myActions })

  async function run(fn: () => Promise<unknown>) {
    try { setError(null); await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  async function addAction(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await run(async () => { await insertRow('actions', { title: title.trim(), due_date: due || null }); setTitle(''); setDue(''); await actions.reload() })
  }
  async function reviewed(t: Technique) {
    await run(async () => { await updateRow('techniques', t.id, { last_reviewed_at: new Date().toISOString() }); await techniques.reload() })
  }

  return (
    <>
      <ErrorText error={error} />
      <section aria-labelledby="missions-title" className="mb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold">Recommandations de progression</p>
        <h2 id="missions-title" className="font-fight mb-3 text-3xl text-bone sm:text-4xl">Mes objectifs</h2>
        <MissionList missions={progression.missions.filter(mission => mission.goal !== 'statut').map(mission => ({
          ...mission, benefits: mission.benefits.filter(benefit => !/\b(?:pts|XP|points?)\b/i.test(benefit)),
        }))} />
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-2 lg:row-span-2">
          <div className="flex items-center gap-4 rounded-2xl border border-line bg-panel p-4">
            <span className="gold flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl" aria-hidden="true">🥋</span>
            <div>
              <h1 className="font-display text-2xl leading-none text-bone">Mes révisions</h1>
              <p className="mt-1 text-xs text-ash">{plan.length ? `Tes ${plan.length} priorité${plan.length > 1 ? 's' : ''} de révision, selon tes expériences.` : b.headline}</p>
            </div>
          </div>
          <h2 className="sr-only">À réviser</h2>
          {plan.length ? (
            <ul className="space-y-2">
              {plan.map(({ technique: t, reason, level }) => (
                <li key={t.id} className="flex items-center gap-3 rounded-2xl border border-line bg-panel p-2 pr-3">
                  <Link to={`/capsule/${t.id}?onglet=experiences`} aria-label={`Réviser ${t.name}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <Visual src={familyVisual(t.category)} emblem="柔" className="h-14 w-20 shrink-0 rounded-xl" />
                    <span className="min-w-0">
                      <span className="block truncate font-display text-lg leading-tight text-bone">{t.name}</span>
                      <span className={`block truncate text-xs ${level === 0 ? 'text-red-700' : 'text-ash'}`}>{reason}</span>
                    </span>
                  </Link>
                  {t.owner_id === member.user_id && <button type="button" aria-label={`Marquer ${t.name} révisée`} className="btn-secondary px-2 py-1 text-xs" onClick={() => void reviewed(t)}>Révisée</button>}
                  <Chevron className="h-5 w-5 shrink-0 text-ash" />
                </li>
              ))}
            </ul>
          ) : <Empty>Rien à réviser : continue comme ça.</Empty>}
        </section>
        <Card>
          <CardTitle>Priorités du jour</CardTitle>
          {b.priorities.length ? (
            <ol className="space-y-3">
              {b.priorities.map((p, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-display text-2xl text-gold">{i + 1}</span>
                  <div>
                    <Link to={p.to} className="font-medium text-bone hover:underline">{p.title}</Link> <Badge tone={p.level === 'haute' ? 'warn' : 'neutral'}>{p.level}</Badge>
                    <p className="text-sm text-ash">{p.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : <Empty>Rien d'urgent.</Empty>}
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle>Actions</CardTitle>
          <form onSubmit={addAction} className="mb-4 flex flex-wrap gap-2">
            <input className="input flex-1" placeholder="Nouvelle action (ex. filmer ma garde)" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nouvelle action" />
            <input className="input w-40" type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Échéance" />
            <button className="btn-primary">Ajouter</button>
          </form>
          {myActions.length ? (
            <ul className="divide-y divide-stone-100">
              {myActions.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2 text-sm">
                  <input type="checkbox" checked={a.done} aria-label={`Terminer ${a.title}`} onChange={() => void run(async () => { await updateRow('actions', a.id, { done: !a.done }); await actions.reload() })} />
                  <span className={`flex-1 ${a.done ? 'text-stone-400 line-through' : ''}`}>{a.title}</span>
                  {a.due_date && <span className={`text-xs ${!a.done && a.due_date < today ? 'text-red-700' : 'text-stone-500'}`}>{formatDateFr(a.due_date)}</span>}
                  <button className="text-xs text-stone-400 hover:text-red-700" onClick={() => void run(async () => { await deleteRow('actions', a.id); await actions.reload() })}>Supprimer</button>
                </li>
              ))}
            </ul>
          ) : <Empty>Aucune action.</Empty>}
        </Card>
      </div>
    </>
  )
}
