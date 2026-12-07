import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Technique } from '../types'
import StarRating from './StarRating'
import { DIFFICULTY_LABELS, EFFICACY_LABELS, PREFERENCE_LABELS } from '../lib/ratings'

/* P0 07/12 : notation rapide depuis le profil. Autoévaluation distincte des expériences :
 * aucune expérience créée, aucun point attribué. La confirmation n'apparaît qu'après persistance. */
export type AssessmentField = 'efficacy' | 'difficulty' | 'preference'
export type Assessment = Partial<Record<AssessmentField, number | null>>
type RowState = { status: 'idle' | 'saving' | 'saved' | 'error'; error?: string }
type Filter = 'all' | 'todo' | 'confirmed'

const FILTERS: [Filter, string][] = [['all', 'Toutes'], ['todo', 'À évaluer'], ['confirmed', 'Efficacité confirmée']]

export default function AssessmentList({ techniques, assessments, save, compact = false }: {
  compact?: boolean
  techniques: Technique[]
  assessments: Record<string, Assessment>
  save: (techniqueId: string, patch: Assessment) => Promise<void>
}) {
  const [persisted, setPersisted] = useState<Record<string, Assessment>>(assessments)
  const [shown, setShown] = useState<Record<string, Assessment>>(assessments)
  const [state, setState] = useState<Record<string, RowState>>({})
  const [open, setOpen] = useState<string | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const seq = useRef<Record<string, number>>({})

  async function rate(id: string, field: AssessmentField, value: number) {
    const key = `${id}:${field}`
    const n = (seq.current[key] ?? 0) + 1
    seq.current[key] = n
    setShown((s) => ({ ...s, [id]: { ...s[id], [field]: value } }))
    setState((s) => ({ ...s, [id]: { status: 'saving' } }))
    try {
      await save(id, { [field]: value })
      if (seq.current[key] !== n) return
      setPersisted((p) => ({ ...p, [id]: { ...p[id], [field]: value } }))
      setState((s) => ({ ...s, [id]: { status: 'saved' } }))
    } catch (e) {
      if (seq.current[key] !== n) return
      setShown((s) => ({ ...s, [id]: { ...s[id], [field]: persisted[id]?.[field] ?? null } }))
      setState((s) => ({ ...s, [id]: { status: 'error', error: e instanceof Error ? e.message : String(e) } }))
    }
  }

  const eff = (id: string) => persisted[id]?.efficacy ?? null
  const visible = techniques.filter((t) => filter === 'all' || (filter === 'todo' ? eff(t.id) == null : (eff(t.id) ?? 0) >= 4))

  return (
    <div>
      {!compact && <div role="tablist" aria-label="Filtrer les techniques" className="mb-3 flex flex-wrap gap-2">
        {FILTERS.map(([f, label]) => (
          <button key={f} type="button" role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-sm font-semibold ${filter === f ? 'gold' : 'border border-line text-ash'}`}>{label}</button>
        ))}
      </div>}
      <ul className="divide-y divide-line rounded-2xl border border-line bg-panel">
        {visible.map((t) => {
          const st = state[t.id]
          return (
            <li key={t.id} aria-label={t.name} className="px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link to={`/capsule/${t.id}`} className="min-w-0 flex-1 truncate font-semibold text-bone hover:text-gold-light">{t.name}</Link>
                <StarRating value={shown[t.id]?.efficacy ?? null} label="Efficacité" labels={EFFICACY_LABELS} onChange={(n) => void rate(t.id, 'efficacy', n)} />
                <span className="w-24 text-right text-xs" aria-live="polite">
                  {st?.status === 'saving' && <span className="text-ash">Enregistrement…</span>}
                  {st?.status === 'saved' && <span className="text-emerald-400">Enregistré ✓</span>}
                </span>
                <button type="button" className="text-xs text-gold-light underline-offset-2 hover:underline" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>Difficulté et préférence</button>
              </div>
              {st?.status === 'error' && <p role="alert" className="mt-1 text-xs text-red-400">Non enregistré : {st.error}</p>}
              {open === t.id && (
                <div className="mt-2 flex flex-wrap gap-4 text-xs text-ash">
                  <span>Difficulté <StarRating value={shown[t.id]?.difficulty ?? null} label="Difficulté" labels={DIFFICULTY_LABELS} size="sm" onChange={(n) => void rate(t.id, 'difficulty', n)} /></span>
                  <span>Préférence <StarRating value={shown[t.id]?.preference ?? null} label="Préférence" labels={PREFERENCE_LABELS} size="sm" onChange={(n) => void rate(t.id, 'preference', n)} /></span>
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
