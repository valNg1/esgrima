import { useState } from 'react'
import type { ExperienceContext, ExperienceFeeling } from '../types'
import { CONTEXTS } from '../lib/experiences'
import { STAR_LABELS, feelingFromRating } from '../lib/ratings'
import StarRating from './StarRating'

const KEY = 'esgrima:lastContext'
function lastContext(): ExperienceContext {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'cours' || v === 'drill' || v === 'randori' || v === 'competition' ? v : 'cours'
  } catch { return 'cours' }
}
function remember(c: ExperienceContext) {
  try { localStorage.setItem(KEY, c) } catch { /* stockage indisponible */ }
}

export interface NewExperience { rating: number; feeling: ExperienceFeeling; context: ExperienceContext; experienced_on: string; comment: string | null }
export type ExperiencePatch = Partial<{ rating: number; feeling: ExperienceFeeling; context: ExperienceContext; comment: string | null; experienced_on: string }>

interface Props {
  techniqueName: string
  today: string
  onCreate: (e: NewExperience) => Promise<string>
  onUpdate: (id: string, patch: ExperiencePatch) => Promise<void>
}

export default function ExperienceRating({ techniqueName, today, onCreate, onUpdate }: Props) {
  const [rating, setRating] = useState<number | null>(null)
  const [savedId, setSavedId] = useState<string | null>(null)
  const [context, setContext] = useState<ExperienceContext>(lastContext)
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
    const previous = rating
    setRating(n)
    void guard(async () => {
      try {
        if (savedId) {
          await onUpdate(savedId, { rating: n, feeling: feelingFromRating(n) })
          setDone(`Avis modifié : ${STAR_LABELS[n - 1].toLowerCase()}.`)
        } else {
          const id = await onCreate({ rating: n, feeling: feelingFromRating(n), context, experienced_on: today, comment: null })
          setSavedId(id)
          remember(context)
          setDone(`Enregistré : ${STAR_LABELS[n - 1].toLowerCase()}.`)
        }
      } catch (e) {
        setRating(previous)
        throw e
      }
    })
  }

  function pickContext(c: ExperienceContext) {
    setContext(c)
    if (savedId) void guard(async () => { await onUpdate(savedId, { context: c }); remember(c); setDone('Contexte mis à jour.') })
  }

  function saveDetails() {
    if (!savedId) return
    if (date > today) { setError('La date ne peut pas être dans le futur.'); return }
    void guard(async () => {
      await onUpdate(savedId, { context, comment: comment.trim() || null, experienced_on: date })
      setDetails(false)
      setDone('Détails ajoutés.')
    })
  }

  function again() {
    setRating(null); setSavedId(null); setComment(''); setDate(today); setDetails(false); setDone(null); setError(null)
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
        <StarRating value={rating} onChange={rate} label="Ton ressenti" size="lg" />
      </div>
      <p className="mt-1 h-5 text-sm text-stone-500">{rating ? STAR_LABELS[rating - 1] : 'Touche une étoile'}</p>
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
