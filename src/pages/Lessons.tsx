import { useStaffIds } from '../hooks/useStaffIds'
import { libraryTechniques } from '../lib/sharing'
import { useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { canManage } from '../lib/roles'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { formatDateFr, todayIso } from '../lib/dates'
import type { Lesson, LessonStatus, Technique } from '../types'
import TechniquePicker from '../components/TechniquePicker'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

const STATUS: Record<LessonStatus, string> = { preparation: 'En préparation', pret: 'Prêt (visible élèves)', donne: 'Donné', annule: 'Annulé' }
type Draft = { title: string; planned_date: string; status: LessonStatus; audience: string; objectives: string; warmup: string; plan: string; debrief: string; technique_ids: string[] }
const EMPTY: Draft = { title: '', planned_date: '', status: 'preparation', audience: '', objectives: '', warmup: '', plan: '', debrief: '', technique_ids: [] }

export default function Lessons() {
  const { member } = useSession()
  const staff = canManage(member?.role)
  const today = todayIso()
  const lessons = useRows<Lesson>('lessons', 'planned_date', false)
  const staffIds = useStaffIds()
  const techniques = useRows<Technique>('techniques', 'name')
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null)
  const [d, setD] = useState<Draft>(EMPTY)
  const [error, setError] = useState<string | null>(null)
  const names = new Map(techniques.rows.map((t) => [t.id, t.name]))
  const myTech = libraryTechniques(techniques.rows, member?.user_id ?? '', staffIds)
  const upcoming = lessons.rows.filter((l) => !l.planned_date || l.planned_date >= today).filter((l) => l.status !== 'donne' && l.status !== 'annule').sort((a, b) => (a.planned_date ?? '9').localeCompare(b.planned_date ?? '9'))
  const history = lessons.rows.filter((l) => !upcoming.includes(l))

  function open(l: Lesson | 'new') {
    setEditing(l)
    setD(l === 'new' ? EMPTY : { title: l.title, planned_date: l.planned_date ?? '', status: l.status, audience: l.audience ?? '', objectives: l.objectives ?? '', warmup: l.warmup ?? '', plan: l.plan ?? '', debrief: l.debrief ?? '', technique_ids: l.technique_ids })
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const row = { ...d, planned_date: d.planned_date || null, audience: d.audience || null, objectives: d.objectives || null, warmup: d.warmup || null, plan: d.plan || null, debrief: d.debrief || null }
    try {
      setError(null)
      if (editing === 'new') await insertRow('lessons', row)
      else if (editing) await updateRow('lessons', editing.id, row)
      setEditing(null)
      await lessons.reload()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }
  const f = (k: keyof Draft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })

  const render = (l: Lesson) => (
    <Card key={l.id}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-medium">{l.title}</p>
          <p className="text-sm text-stone-500">{formatDateFr(l.planned_date)}{l.audience ? ` · ${l.audience}` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={l.status === 'pret' ? 'accent' : l.status === 'donne' ? 'ok' : 'neutral'}>{STATUS[l.status]}</Badge>
          {staff && <button className="text-xs underline" onClick={() => open(l)}>Modifier</button>}
          {staff && <button className="text-xs text-red-700 underline" onClick={() => { if (window.confirm(`Supprimer « ${l.title} » ?`)) void deleteRow('lessons', l.id).then(lessons.reload) }}>Supprimer</button>}
        </div>
      </div>
      {l.objectives && <p className="mt-2 text-sm"><span className="font-medium">Objectifs · </span>{l.objectives}</p>}
      {l.warmup && <p className="mt-1 whitespace-pre-wrap text-sm"><span className="font-medium">Échauffement · </span>{l.warmup}</p>}
      {l.plan && <p className="mt-1 whitespace-pre-wrap text-sm"><span className="font-medium">Déroulé · </span>{l.plan}</p>}
      {l.technique_ids.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{l.technique_ids.map((id) => <Badge key={id} tone="accent">{names.get(id) ?? 'technique'}</Badge>)}</p>}
      {l.debrief && <p className="mt-2 whitespace-pre-wrap rounded bg-stone-50 p-2 text-sm"><span className="font-medium">Débrief · </span>{l.debrief}</p>}
    </Card>
  )

  return (
    <>
      <PageHeader title="Cours" subtitle={staff ? 'Préparer, donner, débriefer. Un cours « Prêt » devient visible des élèves.' : 'Cours publiés par tes enseignants.'} action={staff ? <button className="btn-primary" onClick={() => open('new')}>Préparer un cours</button> : undefined} />
      <ErrorText error={error} />
      {editing && staff && (
        <Card className="mb-6">
          <CardTitle>{editing === 'new' ? 'Nouveau cours' : `Modifier · ${editing.title}`}</CardTitle>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2"><Field label="Titre *"><input className="input" required value={d.title} onChange={f('title')} /></Field></div>
            <Field label="Date"><input className="input" type="date" value={d.planned_date} onChange={f('planned_date')} /></Field>
            <Field label="Statut"><select className="input" value={d.status} onChange={f('status')}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <div className="sm:col-span-2"><Field label="Public (niveau, groupe)"><input className="input" value={d.audience} onChange={f('audience')} /></Field></div>
            <div className="sm:col-span-3"><Field label="Objectifs pédagogiques"><textarea className="input h-16" value={d.objectives} onChange={f('objectives')} /></Field></div>
            <Field label="Échauffement"><textarea className="input h-28" value={d.warmup} onChange={f('warmup')} /></Field>
            <div className="sm:col-span-2"><Field label="Déroulé (technique, drills, situations, sparring)"><textarea className="input h-28" value={d.plan} onChange={f('plan')} /></Field></div>
            <div className="sm:col-span-3"><Field label="Techniques du cours"><TechniquePicker techniques={myTech} value={d.technique_ids} onChange={(ids) => setD({ ...d, technique_ids: ids })} /></Field></div>
            <div className="sm:col-span-3"><Field label="Débrief (après le cours)"><textarea className="input h-20" value={d.debrief} onChange={f('debrief')} /></Field></div>
            <div className="flex justify-end gap-2 sm:col-span-3">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn-primary">Enregistrer</button>
            </div>
          </form>
        </Card>
      )}
      {lessons.loading ? <Loading /> : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3"><CardTitle>À venir ({upcoming.length})</CardTitle>{upcoming.length ? upcoming.map(render) : <Empty>Aucun cours à venir.</Empty>}</div>
          <div className="space-y-3"><CardTitle>Historique ({history.length})</CardTitle>{history.length ? history.map(render) : <Empty>Pas encore d'historique.</Empty>}</div>
        </div>
      )}
    </>
  )
}
