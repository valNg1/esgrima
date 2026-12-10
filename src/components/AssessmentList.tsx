import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Technique } from '../types'
import StarRating from './StarRating'
import { AXES, BADGE_MIN, evaluationStatus } from '../lib/evaluation'
import type { TechniqueAssessment } from '../types'

/* Arbitrage DT/PO du 09/12 : l'Arsenal est la source unique des évaluations, trois axes Facilité / Efficacité / Expérience.
 * Aucune expérience créée, aucun point attribué. La confirmation n'apparaît qu'après persistance.
 * L'ancienne note de difficulté est conservée et affichée, hors calcul ; la préférence redevient saisissable (ESG-0065, matrice). */
export type AssessmentField = 'ease' | 'efficacy' | 'experience'
export type Assessment = Partial<Record<AssessmentField | 'difficulty' | 'preference', number | null>>
/** ESG-0065 : préférence (matrice de compétences, arbitrage PO du 10/12/2026), saisie à part, sans effet sur le badge. */
const PREFERENCE = { key: 'preference' as const, label: 'Préférence', levels: ['Je ne l’utilise jamais', 'Je l’utilise rarement', 'Je l’utilise parfois', 'Je l’utilise souvent', 'Ma technique favorite'] }
const ROW_AXES = [...AXES, PREFERENCE]
type RowState = { status: 'idle' | 'saving' | 'saved' | 'error'; error?: string }
type Filter = 'all' | 'todo' | 'reinforce' | 'badge'

const FILTERS: [Filter, string][] = [['all', 'Toutes'], ['todo', 'À compléter'], ['reinforce', 'À renforcer'], ['badge', 'Badges']]

type ConfirmState = { status: 'idle' | 'saving' | 'confirmed' | 'error'; error?: string }
const FIELDS: AssessmentField[] = ['ease', 'efficacy', 'experience']
const asRow = (a: Assessment | undefined) => ({ ease: a?.ease ?? null, efficacy: a?.efficacy ?? null, experience: a?.experience ?? null }) as TechniqueAssessment

function StatusChip({ a }: { a: Assessment | undefined }) {
  const status = evaluationStatus(asRow(a))
  const label = (keys: AssessmentField[]) => AXES.filter((x) => keys.includes(x.key)).map((x) => x.label.toLowerCase()).join(', ')
  if (status === 'badge') return <span className="w-fit self-start rounded-full bg-gold/20 px-2 py-0.5 text-xs font-semibold text-gold-light">Badge ✓</span>
  if (status === 'reinforce') return <span className="w-fit self-start rounded-full bg-red-400/15 px-2 py-0.5 text-xs font-semibold text-red-300">À renforcer · {label(FIELDS.filter((f) => a?.[f] != null && (a[f] as number) < BADGE_MIN))}</span>
  if (status === 'incomplete') return <span className="w-fit self-start rounded-full border border-line px-2 py-0.5 text-xs text-ash">À compléter · {label(FIELDS.filter((f) => a?.[f] == null))}</span>
  return null
}
const same = (a: Assessment, b: Assessment) => FIELDS.every((f) => (a[f] ?? null) === (b[f] ?? null))

export default function AssessmentList({ techniques, assessments, save, saveAll, compact = false, filters = true }: {
  compact?: boolean
  /** ESG-0061 : liste d'une famille sans onglets de filtre. */
  filters?: boolean
  /** ESG-0055 (fiche) : enregistre les trois notes et renvoie les valeurs relues en base. */
  saveAll?: (techniqueId: string, values: Assessment) => Promise<Assessment>
  techniques: Technique[]
  assessments: Record<string, Assessment>
  save: (techniqueId: string, patch: Assessment) => Promise<void>
}) {
  const [persisted, setPersisted] = useState<Record<string, Assessment>>(assessments)
  const [shown, setShown] = useState<Record<string, Assessment>>(assessments)
  const [state, setState] = useState<Record<string, RowState>>({})
  const [filter, setFilter] = useState<Filter>('all')
  const seq = useRef<Record<string, number>>({})
  const [confirm, setConfirm] = useState<Record<string, ConfirmState>>({})

  async function saveEvaluation(id: string) {
    if (!saveAll) return
    const values: Assessment = { ease: shown[id]?.ease ?? null, efficacy: shown[id]?.efficacy ?? null, experience: shown[id]?.experience ?? null }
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

  async function rate(id: string, field: AssessmentField | 'preference', value: number) {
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

  const statusOf = (id: string) => evaluationStatus(asRow(persisted[id]))
  const visible = techniques.filter((t) => filter === 'all' || (filter === 'todo' ? ['unrated', 'incomplete'].includes(statusOf(t.id)) : statusOf(t.id) === filter))
  const legacy = (id: string) => {
    const a = persisted[id]
    if (a?.difficulty == null) return null
    return <p className="mt-1 text-xs text-ash">Ancienne note conservée, hors calcul : difficulté {a.difficulty}/5</p>
  }

  return (
    <div>
      {!compact && filters && <div role="tablist" aria-label="Filtrer les techniques" className="mb-3 flex flex-wrap gap-2">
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
                    {ROW_AXES.map((axis) => (
                      <div key={axis.key} className="contents">
                        <span className="text-sm text-ash">{axis.label}</span>
                        <StarRating value={shown[t.id]?.[axis.key] ?? null} label={axis.label} labels={axis.levels} onChange={(n) => void rate(t.id, axis.key, n)} />
                        <span className="hidden sm:block" />
                      </div>
                    ))}
                  </div>
                  <StatusChip a={persisted[t.id]} />
                  {legacy(t.id)}
                  <p className="min-h-5 text-xs" aria-live="polite">
                    {st?.status === 'saving' && <span className="text-ash">Enregistrement…</span>}
                    {st?.status === 'saved' && <span className="text-emerald-400">Enregistré ✓</span>}
                  </p>
                  {st?.status === 'error' && <p role="alert" className="text-xs text-red-400">Non enregistré : {st.error}</p>}
                </div>
              ) : (<>
              <div className="flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
                  <Link to={`/capsule/${t.id}`} className="min-w-0 break-words font-semibold leading-snug text-bone hover:text-gold-light sm:flex-1 sm:truncate">{t.name}</Link>
                  <StatusChip a={persisted[t.id]} />
                  <span className="text-xs" aria-live="polite">
                    {st?.status === 'saving' && <span className="text-ash">Enregistrement…</span>}
                    {st?.status === 'saved' && <span className="text-emerald-400">Enregistré ✓</span>}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">
                  {ROW_AXES.map((axis) => (
                    <span key={axis.key} className="inline-flex items-center gap-2 text-xs text-ash">
                      <span className="w-16">{axis.label}</span>
                      <StarRating value={shown[t.id]?.[axis.key] ?? null} label={axis.label} labels={axis.levels} size="sm" onChange={(n) => void rate(t.id, axis.key, n)} />
                    </span>
                  ))}
                </div>
                {st?.status === 'error' && <p role="alert" className="mt-1 text-xs text-red-400">Non enregistré : {st.error}</p>}
                {legacy(t.id)}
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
