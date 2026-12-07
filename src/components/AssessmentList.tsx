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

type ConfirmState = { status: 'idle' | 'saving' | 'confirmed' | 'error'; error?: string }
const FIELDS: AssessmentField[] = ['efficacy', 'difficulty', 'preference']
const same = (a: Assessment, b: Assessment) => FIELDS.every((f) => (a[f] ?? null) === (b[f] ?? null))

export default function AssessmentList({ techniques, assessments, save, saveAll, compact = false }: {
  compact?: boolean
  /** ESG-0055 (fiche) : enregistre les trois notes et renvoie les valeurs relues en base. */
  saveAll?: (techniqueId: string, values: Assessment) => Promise<Assessment>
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
  const [confirm, setConfirm] = useState<Record<string, ConfirmState>>({})

  async function saveEvaluation(id: string) {
    if (!saveAll) return
    const values: Assessment = { efficacy: shown[id]?.efficacy ?? null, difficulty: shown[id]?.difficulty ?? null, preference: shown[id]?.preference ?? null }
    setConfirm((c) => ({ ...c, [id]: { status: 'saving' } }))
    try {
      const stored = await saveAll(id, values)
      if (!same(stored, values)) throw new Error('L’évaluation n’a pas été confirmée par la base. Réessaie.')
      setPersisted((p) => ({ ...p, [id]: stored }))
      setConfirm((c) => ({ ...c, [id]: { status: 'confirmed' } }))
    } catch (e) {
      setConfirm((c) => ({ ...c, [id]: { status: 'error', error: e instanceof Error ? e.message : String(e) } }))
    }
  }

  async function rate(id: string, field: AssessmentField, value: number) {
    const key = `${id}:${field}`
    const n = (seq.current[key] ?? 0) + 1
    seq.current[key] = n
    setShown((s) => ({ ...s, [id]: { ...s[id], [field]: value } }))
    setState((s) => ({ ...s, [id]: { status: 'saving' } }))
    setConfirm((c) => ({ ...c, [id]: { status: 'idle' } }))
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
              {compact ? (
                <div className="space-y-2">
                  <p className="font-display text-lg leading-tight text-bone">{t.name}</p>
                  <div className="grid grid-cols-[6.5rem_auto] items-center gap-x-3 gap-y-1.5 sm:grid-cols-[7rem_auto_1fr]">
                    {([['efficacy', 'Efficacité', EFFICACY_LABELS], ['difficulty', 'Difficulté', DIFFICULTY_LABELS], ['preference', 'Préférence', PREFERENCE_LABELS]] as const).map(([f, label, labels]) => (
                      <div key={f} className="contents">
                        <span className="text-sm text-ash">{label}</span>
                        <StarRating value={shown[t.id]?.[f] ?? null} label={label} labels={labels} onChange={(n) => void rate(t.id, f, n)} />
                        <span className="hidden sm:block" />
                      </div>
                    ))}
                  </div>
                  <p className="min-h-5 text-xs" aria-live="polite">
                    {st?.status === 'saving' && <span className="text-ash">Enregistrement…</span>}
                    {st?.status === 'saved' && <span className="text-emerald-400">Enregistré ✓</span>}
                  </p>
                  {st?.status === 'error' && <p role="alert" className="text-xs text-red-400">Non enregistré : {st.error}</p>}
                </div>
              ) : (<>
              <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
                  <Link to={`/capsule/${t.id}`} className="min-w-0 break-words font-semibold leading-snug text-bone hover:text-gold-light sm:flex-1 sm:truncate">{t.name}</Link>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StarRating value={shown[t.id]?.efficacy ?? null} label="Efficacité" labels={EFFICACY_LABELS} onChange={(n) => void rate(t.id, 'efficacy', n)} />
                  <span className="w-24 text-right text-xs" aria-live="polite">
                    {st?.status === 'saving' && <span className="text-ash">Enregistrement…</span>}
                    {st?.status === 'saved' && <span className="text-emerald-400">Enregistré ✓</span>}
                  </span>
                  {!compact && <button type="button" className="text-xs text-gold-light underline-offset-2 hover:underline" aria-expanded={open === t.id} onClick={() => setOpen(open === t.id ? null : t.id)}>Difficulté et préférence</button>}
                  </div>
                </div>
                {st?.status === 'error' && <p role="alert" className="mt-1 text-xs text-red-400">Non enregistré : {st.error}</p>}
                {(compact || open === t.id) && (
                  <div className="mt-2 flex flex-wrap gap-4 text-xs text-ash">
                    <span>Difficulté <StarRating value={shown[t.id]?.difficulty ?? null} label="Difficulté" labels={DIFFICULTY_LABELS} size="sm" onChange={(n) => void rate(t.id, 'difficulty', n)} /></span>
                    <span>Préférence <StarRating value={shown[t.id]?.preference ?? null} label="Préférence" labels={PREFERENCE_LABELS} size="sm" onChange={(n) => void rate(t.id, 'preference', n)} /></span>
                  </div>
                )}
              </>)}
              {compact && saveAll && (() => {
                const c = confirm[t.id] ?? { status: 'idle' }
                const empty = FIELDS.every((f) => shown[t.id]?.[f] == null)
                return (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={() => void saveEvaluation(t.id)} disabled={empty || c.status === 'saving'}
                      className="gold min-h-11 rounded-2xl px-5 font-display text-base disabled:cursor-not-allowed disabled:opacity-50">
                      {c.status === 'saving' ? 'Enregistrement…' : 'Enregistrer'}
                    </button>
                    {c.status === 'confirmed' && <span className="text-sm font-semibold text-emerald-400">Évaluation enregistrée ✓</span>}
                    {c.status === 'error' && (
                      <span role="alert" className="flex flex-wrap items-center gap-2 text-sm text-red-400">
                        Évaluation non enregistrée : {c.error}
                        <button type="button" onClick={() => void saveEvaluation(t.id)} className="rounded-xl border border-red-400/60 px-3 py-1 text-xs font-semibold text-red-300 hover:bg-red-400/10">Réessayer</button>
                      </span>
                    )}
                  </div>
                )
              })()}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
