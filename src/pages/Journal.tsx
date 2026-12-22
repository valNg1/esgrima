import { useStaffIds } from '../hooks/useStaffIds'
import { libraryTechniques } from '../lib/sharing'
import { useEffect, useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { formatDateFr, todayIso } from '../lib/dates'
import RelaxationGuide from '../components/RelaxationGuide'
import { RELAXATION_OPTION_LABELS } from '../lib/relaxation'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import SessionHours from '../components/SessionHours'
import type { Experience, GiMode, SessionType, Technique, TrainingSession } from '../types'
import { contextLabel } from '../lib/experiences'
import { experienceDisplay } from '../lib/ratings'
import StarRating from '../components/StarRating'
import SessionRating, { type SessionRatingPatch } from '../components/SessionRating'
import { useGifts } from '../components/GiftProvider'
import { giftEventKey } from '../lib/gifts'
import TechniquePicker from '../components/TechniquePicker'
import { TrainingProfileCard } from '../components/FighterJourney'
import { trainingProfile } from '../lib/trainingProfile'
import SessionSummary, { type SessionSummaryData } from '../components/SessionSummary'
import SessionReportEditor from '../components/SessionReportEditor'
import SessionReportContent from '../components/SessionReportContent'
import { REPORT_CONTEXTS, REPORT_OUTCOMES, REPORT_GRADES, type SessionReport } from '../lib/sessionReport'
import { trainingRhythm } from '../lib/rhythm'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

const TYPES: Record<SessionType, string> = { cours: 'Cours', open_mat: 'Open mat', competition: 'Compétition', prive: 'Cours privé', preparation: 'Préparation physique' }

export default function Journal() {
  const { member } = useSession()
  const today = todayIso()
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const reports = useRows<SessionReport>('sessionReports')
  const [reportSession, setReportSession] = useState<TrainingSession | null>(null)
  const { offer } = useGifts()
  const staff = useStaffIds()
  const techniques = useRows<Technique>('techniques', 'name')
  const experiences = useRows<Experience>('experiences', 'created_at')
  const [form, setForm] = useState({ session_date: today, session_type: 'cours' as SessionType, gi: 'gi' as GiMode, duration_min: '90', intensity: '3', relaxation: '', rounds: '', notes: '', technique_ids: [] as string[] })
  const [error, setError] = useState<string | null>(null)
  const [summary, setSummary] = useState<SessionSummaryData | null>(null)
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const [open, setOpen] = useState(params.get('nouvelle') === '1')
  const loaded = !sessions.loading
  useEffect(() => {
    if (!loaded || !hash.startsWith('#seance-')) return
    document.getElementById(hash.slice(1))?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [loaded, hash])
  if (!member) return null
  const mine = sessions.rows.filter((s) => s.owner_id === member.user_id)
  const myTech = libraryTechniques(techniques.rows, member.user_id, staff)
  const names = new Map(myTech.map((t) => [t.id, t.name]))
  const tprofile = trainingProfile({ sessions: sessions.rows, me: member.user_id, today })

  async function rateSession(s: TrainingSession, p: SessionRatingPatch) {
    const first = 'rating' in p && s.rating == null
    await updateRow('sessions', s.id, 'rating' in p ? { rating: p.rating, rated_at: new Date().toISOString() } : p)
    await sessions.reload()
    if (first) void offer(giftEventKey('session_rating', s.id))
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    try {
      setError(null)
      const me = member!.user_id
      const base = { experiences: experiences.rows, techniques: myTech, me, today }
      const saved = await insertRow<TrainingSession>('sessions', {
        session_date: form.session_date, session_type: form.session_type, gi: form.gi,
        duration_min: form.duration_min ? Number(form.duration_min) : null, intensity: form.intensity ? Number(form.intensity) : null, relaxation: form.relaxation ? Number(form.relaxation) : null,
        rounds: form.rounds ? Number(form.rounds) : null, notes: form.notes || null, technique_ids: form.technique_ids,
      })
      const all = [...sessions.rows.filter((x) => x.id !== saved.id), saved]
      setSummary({
        session: saved, rhythm: trainingRhythm({ ...base, sessions: all }),
      })
      setForm({ ...form, notes: '', rounds: '', technique_ids: [] })
      setOpen(false)
      await sessions.reload()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }

  return (
    <>
      {summary && <SessionSummary data={summary} onClose={() => setSummary(null)} onReport={() => {
        setReportSession(summary.session)
        setSummary(null)
      }} />}
      {!sessions.loading && <div className="mb-6"><TrainingProfileCard profile={tprofile} /></div>}
      <PageHeader title="Mes séances" subtitle="Enregistrer une séance, consulter l’historique, modifier un compte rendu." action={<button className="btn-primary" onClick={() => setOpen(!open)}>{open ? 'Fermer' : 'Nouvelle séance'}</button>} />
      <ErrorText error={error || reports.error} />
      {reportSession && !reports.loading && !reports.error && (
        <div className="mb-6">
          <SessionReportEditor key={reportSession.id} sessionId={reportSession.id} techniques={myTech}
            savedReport={reports.rows.find((report) => report.session_id === reportSession.id)}
            onCancel={() => setReportSession(null)} onSaved={(report) => {
              reports.setRows((rows) => [...rows.filter((row) => row.session_id !== report.session_id), report])
              const rhythm = trainingRhythm({ experiences: experiences.rows, techniques: myTech, me: member.user_id, today,
                sessions: [...sessions.rows.filter((session) => session.id !== reportSession.id), reportSession] })
              setSummary({ session: reportSession, report, rhythm })
              setReportSession(null)
            }} />
        </div>
      )}
      {open && (
        <Card className="mb-6">
          <CardTitle>Nouvelle séance</CardTitle>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-3">
            <Field label="Date"><input className="input" type="date" required value={form.session_date} onChange={(e) => setForm({ ...form, session_date: e.target.value })} /></Field>
            <Field label="Type"><select className="input" value={form.session_type} onChange={(e) => setForm({ ...form, session_type: e.target.value as SessionType })}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            <Field label="Tenue"><select className="input" value={form.gi} onChange={(e) => setForm({ ...form, gi: e.target.value as GiMode })}><option value="gi">Gi</option><option value="nogi">No-gi</option><option value="both">Mixte</option></select></Field>
            <Field label="Durée (min)"><input className="input" type="number" min={0} max={600} value={form.duration_min} onChange={(e) => setForm({ ...form, duration_min: e.target.value })} /></Field>
            <Field label={`Intensité (${form.intensity}/5)`}><input type="range" min={1} max={5} value={form.intensity} onChange={(e) => setForm({ ...form, intensity: e.target.value })} className="w-full" /></Field>
            <Field label="Relâchement (1 à 5, facultatif)"><select className="input" value={form.relaxation} onChange={(e) => setForm({ ...form, relaxation: e.target.value })}><option value="">Non noté</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{RELAXATION_OPTION_LABELS[n]}</option>)}</select></Field>
            <div className="sm:col-span-3"><RelaxationGuide /></div>
            <Field label="Rounds de sparring"><input className="input" type="number" min={0} value={form.rounds} onChange={(e) => setForm({ ...form, rounds: e.target.value })} /></Field>
            <div className="sm:col-span-3"><Field label="Techniques travaillées"><TechniquePicker techniques={myTech} value={form.technique_ids} onChange={(ids) => setForm({ ...form, technique_ids: ids })} /></Field></div>
            <div className="sm:col-span-3"><Field label="Notes (ressenti, erreurs, points à retravailler)"><textarea className="input h-24" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div>
            <div className="flex justify-end sm:col-span-3"><button className="btn-primary">Enregistrer la séance</button></div>
          </form>
        </Card>
      )}
      {sessions.loading ? <Loading /> : mine.length ? (
        <ul className="grid gap-3 xl:grid-cols-2">
          {mine.map((s) => {
            const report = reports.rows.find((entry) => entry.session_id === s.id)
            return (
            <li key={s.id} id={`seance-${s.id}`} className={`scroll-mt-24 rounded-2xl ${hash === `#seance-${s.id}` ? 'ring-2 ring-gold/70' : ''}`}>
              <Card className="h-full">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{formatDateFr(s.session_date)} · {TYPES[s.session_type]}</p>
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    {s.duration_min != null && <span>{s.duration_min} min</span>}
                    {s.intensity != null && <span>intensité {s.intensity}/5</span>}
                    {s.relaxation != null && <span>relâchement {s.relaxation}/5</span>}
                    {s.rounds != null && <span>{s.rounds} rounds</span>}
                    <Badge>{s.gi === 'nogi' ? 'No-gi' : s.gi === 'gi' ? 'Gi' : 'Mixte'}</Badge>
                    <button className="text-stone-400 hover:text-red-700" onClick={() => { if (window.confirm('Supprimer cette séance ?')) void deleteRow('sessions', s.id).then(sessions.reload) }}>Supprimer</button>
                  </div>
                </div>
                {s.technique_ids.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{s.technique_ids.map((id) => <Badge key={id} tone="accent">{names.get(id) ?? 'technique supprimée'}</Badge>)}</p>}
                {s.notes && <p className="mt-2 whitespace-pre-wrap text-sm text-stone-700">{s.notes}</p>}
                <div className="mt-3">
                  {report && <SessionReportContent report={report} />}
                  {report && report.events.length > 0 && (
                    <ul aria-label="Faits techniques confirmés" className="my-2 space-y-1 text-sm">
                      {report.events.map((event) => (
                        <li key={event.id}>
                          <strong>{names.get(event.technique_id) ?? 'Technique indisponible'}</strong>
                          {' · '}{REPORT_CONTEXTS[event.context]}{' · '}{REPORT_OUTCOMES[event.outcome]}
                          {event.relative_grade && ` · grade adverse : ${REPORT_GRADES[event.relative_grade]}`}
                          {event.attempts != null && ` · ${event.attempts} tentative(s)`}
                          {event.successes != null && ` · ${event.successes} réussite(s)`}
                        </li>
                      ))}
                    </ul>
                  )}
                  <button type="button" className="btn-secondary" disabled={reports.loading || Boolean(reports.error)}
                    onClick={() => { setReportSession(s); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>
                    {report ? 'Modifier le compte rendu' : 'Ajouter un compte rendu'}
                  </button>
                </div>
                <SessionRating rating={s.rating ?? null} comment={s.rating_comment ?? null} onSave={(p) => rateSession(s, p)} />
                <SessionHours minutes={s.duration_min} onSave={async (m) => { await updateRow('sessions', s.id, { duration_min: m }); await sessions.reload() }} />
                {experiences.rows.some((e) => e.session_id === s.id) && (
                  <ul aria-label="Expériences de la séance" className="mt-3 space-y-1 border-t border-sand-dark pt-2">
                    {experiences.rows.filter((e) => e.session_id === s.id).map((e) => (
                      <li key={e.id} className="text-sm">
                        <span className="flex items-center gap-2">
                          <Link to={`/capsule/${e.technique_id}`} className="font-medium text-brand-green underline">{names.get(e.technique_id) ?? 'Technique'}</Link>
                          <span className="text-stone-500">· {contextLabel(e.context)}</span>
                          {(() => { const d = experienceDisplay(e); return d.kind === 'stars' ? <StarRating value={d.stars} readOnly size="sm" label={d.label} /> : <span className="text-stone-500">· {d.symbol} {d.label}</span> })()}
                        </span>
                        {e.comment && <span className="block text-stone-700">{e.comment}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </li>
            )
          })}
        </ul>
      ) : <Empty>Aucune séance consignée.</Empty>}
    </>
  )
}
