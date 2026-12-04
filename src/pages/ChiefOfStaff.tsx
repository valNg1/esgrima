import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { buildBriefing } from '../lib/chiefOfStaff'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { formatDateFr, todayIso } from '../lib/dates'
import { masteryLabel } from '../lib/library'
import type { ActionItem, Lesson, SeasonEvent, Technique, TrainingSession } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, PageHeader } from '../components/ui'

export default function ChiefOfStaff() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions')
  const lessons = useRows<Lesson>('lessons')
  const events = useRows<SeasonEvent>('events')
  const actions = useRows<ActionItem>('actions', 'created_at', false)
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [error, setError] = useState<string | null>(null)
  if (!member) return null
  const mine = <T extends { owner_id: string }>(r: T[]) => r.filter((x) => x.owner_id === member.user_id)
  const myActions = mine(actions.rows)
  const b = buildBriefing({ today, role: member.role, techniques: mine(techniques.rows), sessions: mine(sessions.rows), lessons: lessons.rows, events: mine(events.rows), actions: myActions })

  async function run(fn: () => Promise<unknown>) {
    try { setError(null); await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  async function addAction(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    await run(async () => { await insertRow('actions', { title: title.trim(), due_date: due || null }); setTitle(''); setDue(''); await actions.reload() })
  }
  async function reviewed(t: Technique) {
    await run(async () => { await updateRow('techniques', t.id, { last_reviewed_at: new Date().toISOString(), mastery: Math.min(5, t.mastery + 1) }); await techniques.reload() })
  }

  return (
    <>
      <PageHeader title="Chief of Staff" subtitle={`${formatDateFr(today)} — ${b.headline}`} />
      <ErrorText error={error} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardTitle>Priorités du jour</CardTitle>
          {b.priorities.length ? (
            <ol className="space-y-3">
              {b.priorities.map((p, i) => (
                <li key={i} className="flex gap-3">
                  <span className="font-display text-xl text-stone-300">{i + 1}</span>
                  <div>
                    <Link to={p.to} className="font-medium hover:underline">{p.title}</Link> <Badge tone={p.level === 'haute' ? 'warn' : 'neutral'}>{p.level}</Badge>
                    <p className="text-sm text-stone-500">{p.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : <Empty>Rien d'urgent.</Empty>}
        </Card>
        <Card>
          <CardTitle>À réviser</CardTitle>
          {b.toReview.length ? (
            <ul className="divide-y divide-stone-100">
              {b.toReview.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span><span className="font-medium">{t.name}</span><br /><span className="text-xs text-stone-500">{masteryLabel(t.mastery)} · {t.last_reviewed_at ? `révisée le ${formatDateFr(t.last_reviewed_at)}` : 'jamais révisée'}</span></span>
                  <button className="btn-secondary text-xs" onClick={() => void reviewed(t)}>Révisée</button>
                </li>
              ))}
            </ul>
          ) : <Empty>Aucune technique à réviser.</Empty>}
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
