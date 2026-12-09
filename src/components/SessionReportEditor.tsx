import { suggestedTechniques } from '../lib/reportSuggestions'
import { useState, type FormEvent } from 'react'
import { saveSessionReport } from '../lib/api'
import { REPORT_CONTEXTS, REPORT_OUTCOMES, REPORT_GRADES, type ReportEvent, type SessionReport } from '../lib/sessionReport'
import type { Technique } from '../types'
import { Card, CardTitle, ErrorText, Field } from './ui'

interface Props {
  sessionId: string
  savedReport: SessionReport | undefined
  techniques: Technique[]
  onSaved: (report: SessionReport) => void
  onCancel: () => void
}

export default function SessionReportEditor({ sessionId, savedReport, techniques, onSaved, onCancel }: Props) {
  const [body, setBody] = useState(savedReport?.body ?? '')
  type EventDraft = Omit<ReportEvent, 'context' | 'outcome'> & {
    context: ReportEvent['context'] | ''
    outcome: ReportEvent['outcome'] | ''
  }
  const [events, setEvents] = useState<EventDraft[]>(savedReport?.events ?? [])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])
  const suggestions = suggestedTechniques(body, techniques, [...dismissed, ...events.map((event) => event.technique_id)])
  function addDraft(techniqueId = '') {
    setEvents((current) => current.length >= 50 ? current : [...current, {
      id: crypto.randomUUID(), technique_id: techniqueId, context: '', outcome: '', relative_grade: null, attempts: null, successes: null,
    }])
  }

  function update(id: string, patch: Partial<EventDraft>) {
    setEvents((current) => current.map((event) => event.id === id ? { ...event, ...patch } : event))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      const confirmed = events.filter((event): event is ReportEvent => Boolean(event.context && event.outcome))
      if (confirmed.length !== events.length) throw new Error('Choisis le contexte et le résultat de chaque fait.')
      onSaved(await saveSessionReport(sessionId, body, confirmed, savedReport?.revision ?? null))
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardTitle>{savedReport ? 'Modifier le compte rendu' : 'Raconter la séance'}</CardTitle>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Récit de séance">
          <textarea className="input min-h-28" maxLength={16000} value={body}
            placeholder="Saisis ton récit ou utilise le micro de ton clavier."
            onChange={(event) => setBody(event.target.value)} />
        </Field>
        <button type="button" className="btn-secondary" disabled={!body.trim()} onClick={() => setShowSuggestions(!showSuggestions)}>
          {showSuggestions ? 'Masquer les suggestions' : 'Suggérer des techniques depuis le récit'}
        </button>
        {showSuggestions && <section className="rounded-xl border border-line p-3" aria-label="Techniques suggérées">
          <p className="text-sm text-ash">Correspondances trouvées dans le texte et ton arsenal. Un fait est enregistré seulement après ta confirmation.</p>
          {suggestions.length ? <ul className="mt-2 space-y-2">{suggestions.map((technique) => <li key={technique.id} className="flex flex-wrap gap-2">
            <strong>{technique.name}</strong>
            <button type="button" className="underline" disabled={events.length >= 50} onClick={() => addDraft(technique.id)}>Ajouter aux faits</button>
            <button type="button" className="underline" onClick={() => setDismissed((current) => [...current, technique.id])}>Écarter</button>
          </li>)}</ul> : <p>Aucune nouvelle correspondance.</p>}
        </section>}
        {events.map((event, index) => (
          <fieldset key={event.id} className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-3">
            <legend>Fait technique {index + 1}</legend>
            <Field label="Technique">
              <select className="input" required value={event.technique_id} onChange={(e) => update(event.id, { technique_id: e.target.value })}>
                <option value="">Choisir une technique</option>
                {event.technique_id && !techniques.some((t) => t.id === event.technique_id) && <option value={event.technique_id}>Technique indisponible</option>}
                {techniques.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </Field>
            <Field label="Contexte"><select className="input" required value={event.context} onChange={(e) => update(event.id, { context: e.target.value as ReportEvent['context'] })}>
              <option value="">Choisir</option>{Object.entries(REPORT_CONTEXTS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></Field>
            <Field label="Résultat"><select className="input" required value={event.outcome} onChange={(e) => {
              const outcome = e.target.value as ReportEvent['outcome']
              update(event.id, outcome === 'received' ? { outcome, attempts: null, successes: null } : { outcome })
            }}>
              <option value="">Choisir</option>{Object.entries(REPORT_OUTCOMES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></Field>
            <Field label="Grade adverse"><select className="input" value={event.relative_grade ?? ''} onChange={(e) => update(event.id, { relative_grade: (e.target.value || null) as ReportEvent['relative_grade'] })}>
              <option value="">Inconnu</option>{Object.entries(REPORT_GRADES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></Field>
            {event.outcome !== 'received' && <>
              <Field label="Tentatives"><input className="input" type="number" min={1} placeholder="Inconnu"
                value={event.attempts ?? ''} onChange={(e) => update(event.id, { attempts: e.target.value === '' ? null : e.target.valueAsNumber })} /></Field>
              <Field label="Réussites"><input className="input" type="number" min={0} max={event.attempts ?? undefined} placeholder="Inconnu"
                value={event.successes ?? ''} onChange={(e) => update(event.id, { successes: e.target.value === '' ? null : e.target.valueAsNumber })} /></Field>
            </>}
            <button type="button" className="text-sm underline sm:col-span-3" onClick={() => setEvents((current) => current.filter((entry) => entry.id !== event.id))}>Retirer ce fait</button>
          </fieldset>
        ))}
        <button type="button" className="btn-secondary" disabled={!techniques.length || events.length >= 50} onClick={() => addDraft()}>Ajouter un fait technique</button>
        {!techniques.length && <p className="text-sm">Ajoute une technique à ton arsenal pour pouvoir l’associer.</p>}
        <ErrorText error={error} />
        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" className="btn-secondary" disabled={saving} onClick={onCancel}>Annuler</button>
          <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Confirmer le compte rendu'}</button>
        </div>
      </form>
    </Card>
  )
}
