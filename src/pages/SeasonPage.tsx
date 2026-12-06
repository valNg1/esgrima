import { useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { currentSeason, defaultSeasonDates, seasonProgress } from '../lib/season'
import { formatDateFr, todayIso } from '../lib/dates'
import type { Season, SeasonEvent, SeasonEventKind, SeasonEventStatus } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

const KINDS: Record<SeasonEventKind, string> = { competition: 'Compétition', grade: 'Passage de grade', stage: 'Stage / séminaire', objectif: 'Objectif', autre: 'Autre' }
const STATUSES: Record<SeasonEventStatus, string> = { prevu: 'Prévu', fait: 'Fait', annule: 'Annulé' }

export default function SeasonPage() {
  const { member } = useSession()
  const today = todayIso()
  const seasons = useRows<Season>('seasons', 'start_date', false)
  const events = useRows<SeasonEvent>('events', 'event_date')
  const [error, setError] = useState<string | null>(null)
  const [sd, setSd] = useState({ ...defaultSeasonDates(today), objectives: '' })
  const [ev, setEv] = useState({ event_date: today, kind: 'competition' as SeasonEventKind, title: '', notes: '' })
  if (!member) return null
  const mySeasons = seasons.rows.filter((s) => s.owner_id === member.user_id)
  const myEvents = events.rows.filter((e) => e.owner_id === member.user_id)
  const season = currentSeason(mySeasons, today) ?? mySeasons[0] ?? null
  const inSeason = season ? myEvents.filter((e) => e.season_id === season.id || (!e.season_id && e.event_date >= season.start_date && e.event_date <= season.end_date)) : myEvents

  async function run(fn: () => Promise<unknown>) {
    try { setError(null); await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  async function addSeason(e: FormEvent) {
    e.preventDefault()
    await run(async () => { await insertRow('seasons', { ...sd, objectives: sd.objectives || null }); await seasons.reload() })
  }
  async function addEvent(e: FormEvent) {
    e.preventDefault()
    if (!ev.title.trim()) return
    await run(async () => { await insertRow('events', { ...ev, title: ev.title.trim(), notes: ev.notes || null, season_id: season?.id ?? null }); setEv({ ...ev, title: '', notes: '' }); await events.reload() })
  }

  return (
    <>
      <PageHeader title="Pilotage de la saison" subtitle="Objectifs, compétitions, passages de grade et stages sur une même ligne de temps." />
      <ErrorText error={error} />
      {seasons.loading ? <Loading /> : !season ? (
        <Card className="max-w-3xl">
          <CardTitle>Créer la saison</CardTitle>
          <form onSubmit={addSeason} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Libellé"><input className="input" value={sd.label} onChange={(e) => setSd({ ...sd, label: e.target.value })} /></Field></div>
            <Field label="Début"><input className="input" type="date" value={sd.start_date} onChange={(e) => setSd({ ...sd, start_date: e.target.value })} /></Field>
            <Field label="Fin"><input className="input" type="date" value={sd.end_date} onChange={(e) => setSd({ ...sd, end_date: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Objectifs de la saison"><textarea className="input h-20" value={sd.objectives} onChange={(e) => setSd({ ...sd, objectives: e.target.value })} /></Field></div>
            <div className="sm:col-span-2 flex justify-end"><button className="btn-primary">Créer</button></div>
          </form>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-3">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-display text-2xl">{season.label}</p>
                <p className="text-sm text-stone-500">{formatDateFr(season.start_date)} → {formatDateFr(season.end_date)}</p>
              </div>
              <p className="text-sm text-stone-500">{seasonProgress(season, today)} % écoulés</p>
            </div>
            <div className="relative mt-4 h-2 rounded bg-stone-100">
              <div className="h-2 rounded bg-accent" style={{ width: `${seasonProgress(season, today)}%` }} />
              {inSeason.map((e) => {
                const pos = seasonProgress(season, e.event_date)
                return <span key={e.id} title={`${e.title} · ${formatDateFr(e.event_date)}`} className={`absolute -top-1 h-4 w-1 rounded ${e.kind === 'competition' ? 'bg-red-600' : e.kind === 'grade' ? 'bg-amber-500' : 'bg-ink'}`} style={{ left: `${pos}%` }} />
              })}
            </div>
            {season.objectives && <p className="mt-4 whitespace-pre-wrap text-sm"><span className="font-medium">Objectifs · </span>{season.objectives}</p>}
          </Card>
          <Card>
            <CardTitle>Ajouter une échéance</CardTitle>
            <form onSubmit={addEvent} className="space-y-3">
              <Field label="Intitulé *"><input className="input" required value={ev.title} onChange={(e) => setEv({ ...ev, title: e.target.value })} /></Field>
              <Field label="Date"><input className="input" type="date" required value={ev.event_date} onChange={(e) => setEv({ ...ev, event_date: e.target.value })} /></Field>
              <Field label="Type"><select className="input" value={ev.kind} onChange={(e) => setEv({ ...ev, kind: e.target.value as SeasonEventKind })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Notes"><textarea className="input h-16" value={ev.notes} onChange={(e) => setEv({ ...ev, notes: e.target.value })} /></Field>
              <button className="btn-primary w-full">Ajouter</button>
            </form>
          </Card>
          <div className="space-y-3 lg:col-span-2">
            {events.loading ? <Loading /> : inSeason.length ? inSeason.map((e) => (
              <Card key={e.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{e.title} <Badge>{KINDS[e.kind]}</Badge></p>
                    <p className="text-sm text-stone-500">{formatDateFr(e.event_date)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select className="input w-auto text-xs" value={e.status} aria-label={`Statut ${e.title}`} onChange={(x) => void run(async () => { await updateRow('events', e.id, { status: x.target.value }); await events.reload() })}>
                      {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className="text-xs text-stone-400 hover:text-red-700" onClick={() => { if (window.confirm('Supprimer cette échéance ?')) void run(async () => { await deleteRow('events', e.id); await events.reload() }) }}>Supprimer</button>
                  </div>
                </div>
                {e.status === 'fait' && (
                  <input className="input mt-2 text-sm" placeholder="Résultat (ex. 2e place, ceinture bleue obtenue)" defaultValue={e.result ?? ''} aria-label={`Résultat ${e.title}`}
                    onBlur={(x) => { if (x.target.value !== (e.result ?? '')) void run(async () => { await updateRow('events', e.id, { result: x.target.value || null }); await events.reload() }) }} />
                )}
                {e.notes && <p className="mt-2 text-sm text-stone-600">{e.notes}</p>}
              </Card>
            )) : <Empty>Aucune échéance sur cette saison.</Empty>}
          </div>
        </div>
      )}
    </>
  )
}
