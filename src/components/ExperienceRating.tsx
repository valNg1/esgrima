import { useState } from 'react'
import type { ExperienceContext, ExperienceFeeling } from '../types'
import { CONTEXTS } from '../lib/experiences'
import { DIFFICULTY_LABELS, EFFICACY_LABELS, PREFERENCE_LABELS, feelingFromRating } from '../lib/ratings'
import StarRating from './StarRating'

export interface NewExperience { efficacy: number; feeling: ExperienceFeeling; context: ExperienceContext; experienced_on: string; comment: string | null }
export type ExperiencePatch = Partial<{ efficacy: number; difficulty: number; preference: number; feeling: ExperienceFeeling; context: ExperienceContext; comment: string | null; experienced_on: string }>

interface Props {
  techniqueName: string
  today: string
  onCreate: (e: NewExperience) => Promise<string>
  onUpdate: (id: string, patch: ExperiencePatch) => Promise<void>
}

export default function ExperienceRating({ techniqueName, today, onCreate, onUpdate }: Props) {
  const [rating, setRating] = useState<number | null>(null)
  const [difficulty, setDifficulty] = useState<number | null>(null)
  const [preference, setPreference] = useState<number | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [context, setContext] = useState<ExperienceContext | null>(null)
  const [comment, setComment] = useState('')
  const [date, setDate] = useState(today)
  const [details, setDetails] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  async function guard(fn: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError(null)
    try { await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }

  function rate(n: number) {
    setRating(n)
    if (!savedId && !context) return
    save(n, context)
  }

  function save(n: number, ctx: ExperienceContext | null) {
    const previous = rating
    void guard(async () => {
      try {
        if (savedId) {
          await onUpdate(savedId, { efficacy: n, feeling: feelingFromRating(n) })
          setDone(`Efficacité modifiée : ${EFFICACY_LABELS[n - 1].toLowerCase()}.`)
        } else {
          const id = await onCreate({ efficacy: n, feeling: feelingFromRating(n), context: ctx!, experienced_on: today, comment: null })
          setSavedId(id)
          setDone(`Enregistré : ${EFFICACY_LABELS[n - 1].toLowerCase()}.`)
        }
      } catch (e) {
        setRating(previous)
        throw e
      }
    })
  }

  function pickContext(c: ExperienceContext) {
    setContext(c)
    if (savedId) void guard(async () => { await onUpdate(savedId, { context: c }); setDone('Contexte mis à jour.') })
    else if (rating) save(rating, c)
  }

  function saveDetails() {
    if (!savedId) return
    if (date > today) { setError('La date ne peut pas être dans le futur.'); return }
    void guard(async () => {
      await onUpdate(savedId, { context: context!, comment: comment.trim() || null, experienced_on: date })
      setDetails(false)
      setDone('Détails ajoutés.')
    })
  }

  function rateExtra(field: 'difficulty' | 'preference', n: number) {
    if (!savedId) return
    const set = field === 'difficulty' ? setDifficulty : setPreference
    const previous = field === 'difficulty' ? difficulty : preference
    set(n)
    void guard(async () => {
      try {
        await onUpdate(savedId, { [field]: n })
        setDone(field === 'difficulty' ? `Difficulté : ${DIFFICULTY_LABELS[n - 1].toLowerCase()}.` : `Préférence : ${PREFERENCE_LABELS[n - 1].toLowerCase()}.`)
      } catch (e) { set(previous); throw e }
    })
  }

  function again() {
    setDifficulty(null); setPreference(null)
    setRating(null); setSavedId(null); setContext(null); setComment(''); setDate(today); setDetails(false); setDone(null); setError(null)
  }

  return (
    <div className="rounded-3xl bg-white p-5 text-center shadow-sm ring-1 ring-sand-dark">
      <h2 className="font-display text-lg leading-snug">Comment s'est passé ton dernier passage sur <span className="text-brand-green">{techniqueName}</span> ?</h2>
      <div role="radiogroup" aria-label="Contexte" className="mt-3 flex flex-wrap justify-center gap-1.5">
        {CONTEXTS.map((c) => (
          <label key={c.value}>
            <input type="radio" name="ctx" className="peer sr-only" checked={context === c.value} onChange={() => pickContext(c.value)} aria-label={c.label} />
            <span className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-sand-dark px-3 text-sm text-stone-600 transition peer-checked:border-brand-green peer-checked:bg-brand-green peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-brand-blue">{c.label}</span>
          </label>
        ))}
      </div>
      <div className="mt-3 flex justify-center">
        <StarRating value={rating} onChange={rate} label="Efficacité" labels={EFFICACY_LABELS} size="lg" />
      </div>
      <p className="mt-1 min-h-5 text-sm text-stone-500">{rating && !context ? <strong className="text-brand-green">Note pas encore enregistrée : choisis le contexte pour l’enregistrer.</strong> : rating ? EFFICACY_LABELS[rating - 1] : context ? 'Quelle efficacité ? Touche une étoile' : 'Choisis le contexte, puis note l’efficacité'}</p>
      {savedId && (
        <div className="mt-3 grid gap-2 rounded-2xl bg-sand/40 p-3 text-sm sm:grid-cols-2">
          <div><p className="text-stone-600">Difficulté <span className="text-stone-400">(facultatif)</span></p><StarRating value={difficulty} onChange={(n) => rateExtra('difficulty', n)} label="Difficulté" labels={DIFFICULTY_LABELS} /></div>
          <div><p className="text-stone-600">Préférence <span className="text-stone-400">(facultatif)</span></p><StarRating value={preference} onChange={(n) => rateExtra('preference', n)} label="Préférence" labels={PREFERENCE_LABELS} /></div>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {done && <p role="status" className="mt-2 text-sm font-medium text-brand-green">✓ {done}</p>}

      {savedId && !details && (
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" className="btn-secondary" onClick={() => setDetails(true)}>+ Ajouter un détail</button>
          <button type="button" className="btn-secondary" onClick={again}>Nouvelle expérience</button>
        </div>
      )}

      {savedId && details && (
        <div className="mt-5 space-y-3 text-left">
          <label className="block text-sm text-stone-600">Commentaire <span className="text-stone-400">(🎙 micro du clavier pour dicter)</span>
            <textarea className="input mt-1 min-h-20 text-base" lang="fr" autoCapitalize="sentences" spellCheck value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ce qui a marché, ce qui a bloqué…" />
          </label>
          <div className="flex items-end gap-2">
            <label className="text-sm text-stone-600">Date
              <input type="date" className="input mt-1 w-auto" max={today} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <button type="button" className="btn-primary min-h-11 flex-1" disabled={busy} onClick={saveDetails}>Valider</button>
          </div>
        </div>
      )}
    </div>
  )
}
