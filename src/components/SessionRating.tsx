import { useState } from 'react'
import StarRating from './StarRating'
import { STAR_LABELS } from '../lib/ratings'

export type SessionRatingPatch = { rating: number } | { rating_comment: string | null }

export default function SessionRating({ rating, comment, onSave }: { rating: number | null; comment: string | null; onSave: (p: SessionRatingPatch) => Promise<void> }) {
  const [value, setValue] = useState(rating)
  const [text, setText] = useState(comment ?? '')
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function run(fn: () => Promise<void>, ok: string) {
    setError(null)
    try { await fn(); setDone(ok) } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }
  function rate(n: number) {
    const previous = value
    setValue(n)
    void run(async () => { try { await onSave({ rating: n }) } catch (e) { setValue(previous); throw e } }, `Séance évaluée : ${STAR_LABELS[n - 1].toLowerCase()}.`)
  }
  function saveComment() {
    void run(async () => { await onSave({ rating_comment: text.trim() || null }); setEditing(false) }, 'Verbatim enregistré.')
  }

  return (
    <div role="group" aria-label="Évaluer la séance" className="mt-3 rounded-2xl bg-sand/60 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">Ma séance</span>
        <StarRating value={value} onChange={rate} label="Ma séance" />
        {value && !editing && <button type="button" className="text-xs text-brand-green underline" onClick={() => setEditing(true)}>{text ? 'Modifier mon mot' : '+ Ajouter un mot'}</button>}
      </div>
      {text && !editing && <p className="mt-1 text-sm italic text-stone-600">« {text} »</p>}
      {editing && (
        <div className="mt-2 space-y-2">
          <label className="block text-sm text-stone-600">Ton ressenti sur la séance <span className="text-stone-400">(🎙 micro du clavier pour dicter)</span>
            <textarea className="input mt-1 min-h-16 text-base" lang="fr" autoCapitalize="sentences" spellCheck value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <button type="button" className="btn-primary min-h-11 w-full" onClick={saveComment}>Valider</button>
        </div>
      )}
      {done && <p role="status" className="mt-1 text-xs text-brand-green">✓ {done}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  )
}
