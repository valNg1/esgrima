import { useState, type FormEvent } from 'react'
import type { ExperienceContext, ExperienceFeeling } from '../types'
import { CONTEXTS, FEELINGS, validateExperience, type ExperienceDraft } from '../lib/experiences'

const FEELING_STYLE: Record<ExperienceFeeling, string> = {
  reussi: 'peer-checked:bg-brand-green peer-checked:text-white peer-checked:border-brand-green',
  partiel: 'peer-checked:bg-brand-yellow peer-checked:text-ink peer-checked:border-brand-yellow',
  difficulte: 'peer-checked:bg-brand-blue peer-checked:text-white peer-checked:border-brand-blue',
}

export default function ExperienceQuickForm({ today, onSave }: { today: string; onSave: (d: ExperienceDraft & { context: ExperienceContext; feeling: ExperienceFeeling }) => Promise<void> }) {
  const [d, setD] = useState<ExperienceDraft>({ context: null, feeling: null, experienced_on: today, comment: '' })
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateExperience(d, today)
    setErrors(errs)
    setSaved(false)
    if (errs.length || !d.context || !d.feeling) return
    setBusy(true)
    try {
      await onSave({ ...d, context: d.context, feeling: d.feeling, comment: d.comment.trim() })
      setD({ context: null, feeling: null, experienced_on: today, comment: '' })
      setSaved(true)
    } catch (err) {
      setErrors([err instanceof Error ? err.message : String(err)])
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-700">Contexte</legend>
        <div role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {CONTEXTS.map((c) => (
            <label key={c.value} className="relative">
              <input type="radio" name="context" value={c.value} className="peer sr-only" checked={d.context === c.value} onChange={() => setD({ ...d, context: c.value })} aria-label={c.label} />
              <span className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-stone-300 bg-white px-3 text-sm font-medium transition peer-checked:border-ink peer-checked:bg-ink peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue">{c.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-stone-700">Ressenti</legend>
        <div role="radiogroup" className="grid grid-cols-3 gap-2">
          {FEELINGS.map((f) => (
            <label key={f.value} className="relative">
              <input type="radio" name="feeling" value={f.value} className="peer sr-only" checked={d.feeling === f.value} onChange={() => setD({ ...d, feeling: f.value })} aria-label={f.label} />
              <span className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl border border-stone-300 bg-white text-sm font-medium transition peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue ${FEELING_STYLE[f.value]}`}>
                <span aria-hidden="true" className="text-lg leading-none">{f.symbol}</span>{f.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm text-stone-700">Commentaire <span className="text-stone-400">(facultatif — micro du clavier pour dicter)</span>
        <textarea className="input mt-1 min-h-24 text-base" lang="fr" autoCapitalize="sentences" spellCheck enterKeyHint="done" value={d.comment}
          onChange={(e) => setD({ ...d, comment: e.target.value })} placeholder="Ce qui a marché, ce qui a bloqué, la réaction du partenaire…" />
      </label>
      <div className="flex items-end gap-3">
        <label className="block text-sm text-stone-700">Date
          <input type="date" className="input mt-1 w-auto" max={today} value={d.experienced_on} onChange={(e) => setD({ ...d, experienced_on: e.target.value })} />
        </label>
        <button className="btn-primary min-h-12 flex-1" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
      </div>
      {errors.length > 0 && <p role="alert" className="text-sm text-red-700">{errors.join(' ')}</p>}
      {saved && <p role="status" className="text-sm font-medium text-brand-green">Expérience enregistrée. Elle apparaît dans Progression.</p>}
    </form>
  )
}
