import { useState } from 'react'
import CellTechniqueList, { type CellTechniqueRow } from './CellTechniqueList'
import { conquest, familyRows, filterRows, PREFERENCE_FILTERS, type ConquestFilters } from '../lib/conquest'
import { FAIXA, MATRIX_BELTS, type Matrix, type MatrixCriterion } from '../lib/matrix'
import { ARSENAL_LABELS, type ArsenalEntry } from '../lib/arsenal'
import type { MainFamily } from '../lib/families'

const SQUARE: Record<string, string> = { vert: 'bg-emerald-500', orange: 'bg-amber-500', rouge: 'bg-red-500', gris: 'bg-stone-600/60' }
const STATES: { value: ConquestFilters['state']; label: string }[] = [
  { value: 'toutes', label: 'Tous les états' }, { value: 'evaluee', label: 'Évaluées' }, { value: 'incomplete', label: 'Incomplètes' }, { value: 'non_evaluee', label: 'Non évaluées' },
]
const GROUPS = ['arme', 'potentiel', 'acquis', 'non_prioritaire', 'ecartee'] as const

export default function TechnicalConquest({ matrix, arsenal, pending, errors, onRate }: {
  matrix: Matrix
  arsenal: Record<(typeof GROUPS)[number], ArsenalEntry[]>
  pending: Record<string, boolean>
  errors: Record<string, string | null>
  onRate: (row: CellTechniqueRow, field: MatrixCriterion, value: number) => void
}) {
  const [open, setOpen] = useState<MainFamily | null>(null)
  const [filters, setFilters] = useState<ConquestFilters>({ belt: 'toutes', state: 'toutes', preference: 'toutes' })
  const families = conquest(matrix)
  const evaluated = families.reduce((s, f) => s + f.evaluated, 0), total = families.reduce((s, f) => s + f.total, 0)
  const rows = open ? filterRows(familyRows(matrix, open, { pending, errors }), filters) : []
  const label = open ? families.find((f) => f.family === open)!.label : ''

  return (
    <section data-home="conquete" aria-labelledby="conquete-title" className="carbon min-w-0 rounded-3xl border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="conquete-title" className="font-fight text-4xl text-bone sm:text-5xl">Ma conquête technique</h2>
        <p className="text-sm text-ash">{evaluated} / {total} techniques évaluées</p>
      </div>
      <ul aria-label="Familles techniques" className="mt-4 space-y-2">
        {families.map((f) => (
          <li key={f.family}>
            <button type="button" aria-expanded={open === f.family} aria-label={`${f.label} : ${f.evaluated} sur ${f.total} évaluées`}
              onClick={() => { setOpen(open === f.family ? null : f.family); setFilters({ belt: 'toutes', state: 'toutes', preference: 'toutes' }) }}
              className={`grid w-full grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition hover:border-gold/60 sm:grid-cols-[8rem_minmax(0,1fr)_4rem] ${open === f.family ? 'border-gold/70 bg-gold/10' : 'border-line'}`}>
              <span className="min-w-0 break-words text-[13px] font-semibold leading-tight text-bone sm:text-sm">{f.label}</span>
              <span className="flex flex-wrap gap-[3px]" aria-hidden="true">
                {f.squares.length ? f.squares.map((s) => (
                  <span key={s.referenceId} title={`${s.name} · ${FAIXA[s.belt]}${s.ecartee ? ' · écartée de l’arsenal' : ''}`} data-color={s.color} data-ecartee={s.ecartee || undefined}
                    className={`h-3 w-3 rounded-[2px] sm:h-3.5 sm:w-3.5 ${SQUARE[s.color]} ${s.ecartee ? 'opacity-40 ring-1 ring-inset ring-bone/80 [background-image:linear-gradient(135deg,transparent_42%,rgba(255,255,255,.85)_42%,rgba(255,255,255,.85)_58%,transparent_58%)]' : ''}`} />
                )) : <span className="text-xs text-ash">Aucune technique au référentiel</span>}
              </span>
              <span className="text-right text-xs tabular-nums text-ash">{f.evaluated}/{f.total}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ash" aria-label="Légende">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-emerald-500 align-middle" />≥ 4</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-amber-500 align-middle" />entre 3 et 4</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-red-500 align-middle" />≤ 3</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-stone-600/60 align-middle" />non évaluée</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-red-500 opacity-40 ring-1 ring-inset ring-bone/80 align-middle" />écartée de l’arsenal (préférence &lt; 2)</span>
      </p>

      {open && (
        <div role="region" aria-label={`Famille ${label}`} className="mt-4 rounded-2xl border border-gold/40 p-3 sm:p-4">
          <h3 className="font-display text-xl text-bone">{label} · toutes les techniques</h3>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            <label className="text-xs text-ash">Ceinture
              <select className="mt-1 w-full rounded-lg border border-line bg-carbon p-2 text-sm text-bone" value={filters.belt} onChange={(e) => setFilters({ ...filters, belt: e.target.value as ConquestFilters['belt'] })}>
                <option value="toutes">Toutes</option>{MATRIX_BELTS.map((b) => <option key={b} value={b}>{FAIXA[b]}</option>)}
              </select></label>
            <label className="text-xs text-ash">État d’évaluation
              <select className="mt-1 w-full rounded-lg border border-line bg-carbon p-2 text-sm text-bone" value={filters.state} onChange={(e) => setFilters({ ...filters, state: e.target.value as ConquestFilters['state'] })}>
                {STATES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select></label>
            <label className="text-xs text-ash">Préférence
              <select className="mt-1 w-full rounded-lg border border-line bg-carbon p-2 text-sm text-bone" value={filters.preference} onChange={(e) => setFilters({ ...filters, preference: e.target.value as ConquestFilters['preference'] })}>
                {PREFERENCE_FILTERS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select></label>
          </div>
          {rows.length ? <CellTechniqueList rows={rows} onRate={onRate} /> : <p className="mt-3 text-sm text-ash">Aucune technique pour ces filtres.</p>}
        </div>
      )}

      <div className="mt-5">
        <h3 className="font-semibold text-bone">Mon arsenal personnel</h3>
        <ul aria-label="Mon arsenal personnel" className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {GROUPS.map((g) => (
            <li key={g} aria-label={`${ARSENAL_LABELS[g]} : ${arsenal[g].length}`} className="rounded-xl border border-line p-2">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">{ARSENAL_LABELS[g]} · {arsenal[g].length}</span>
              <span className="mt-1 block text-sm text-bone">{arsenal[g].length ? arsenal[g].slice(0, 4).map((t) => t.name).join(', ') + (arsenal[g].length > 4 ? '…' : '') : <span className="text-ash">—</span>}</span>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-[11px] text-ash">Mes armes : moyenne ≥ 4 · Mon potentiel : préférence ≥ 4 et maîtrise &lt; 4 · Mes acquis : maîtrise ≥ 4 et préférence ≤ 2 · Écartées : moyenne ≤ 3 et préférence &lt; 2, conservées mais hors arsenal.</p>
      </div>
    </section>
  )
}
