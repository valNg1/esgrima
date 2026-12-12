import { useCallback, useState } from 'react'
import CellTechniqueList, { type CellTechniqueRow } from './CellTechniqueList'
import { beltReading, conquest, familyRows, filterRows, PREFERENCE_FILTERS, type ConquestFilters } from '../lib/conquest'
import { BELT_COLORS, BELT_LABELS, FAIXA, MATRIX_BELTS, type Matrix, type MatrixCriterion } from '../lib/matrix'
import { Link } from 'react-router-dom'
import { ARSENAL_GROUPS, ARSENAL_LABELS, ARSENAL_RULES, type ArsenalGroup, type PersonalArsenal } from '../lib/arsenal'
import { formatScore } from '../lib/matrix'
import { MAIN_FAMILIES, type MainFamily } from '../lib/families'
import type { TechniqueAssessment } from '../types'

const SQUARE: Record<string, string> = { vert: 'bg-emerald-500', orange: 'bg-amber-500', rouge: 'bg-red-500', gris: 'bg-stone-600/60',
  hachure: 'bg-stone-800 [background-image:repeating-linear-gradient(135deg,rgba(201,161,91,.95)_0,rgba(201,161,91,.95)_1.5px,transparent_1.5px,transparent_4px)] ring-1 ring-inset ring-gold/70' }
const STATES: { value: ConquestFilters['state']; label: string }[] = [
  { value: 'toutes', label: 'Tous les états' }, { value: 'evaluee', label: 'Évaluées' }, { value: 'incomplete', label: 'Incomplètes' }, { value: 'non_evaluee', label: 'Non évaluées' },
]

export default function TechnicalConquest({ matrix, own, arsenal, pending, errors, onRate, initialFamily, initialBelt, radar }: {
  matrix: Matrix
  initialFamily?: string | null
  initialBelt?: string | null
  radar?: { family: MainFamily; value: number | null }[]
  own?: { techniques: { id: string; name: string; category?: string | null }[]; assessments: TechniqueAssessment[] }
  arsenal: PersonalArsenal
  pending: Record<string, boolean>
  errors: Record<string, string | null>
  onRate: (row: CellTechniqueRow, field: MatrixCriterion, value: number) => void
}) {
  const [open, setOpen] = useState<MainFamily | null>(() => (MAIN_FAMILIES as readonly string[]).includes(initialFamily ?? '') ? initialFamily as MainFamily : null)
  const [prev, setPrev] = useState(initialFamily)
  if (initialFamily !== prev) { setPrev(initialFamily); if ((MAIN_FAMILIES as readonly string[]).includes(initialFamily ?? '')) setOpen(initialFamily as MainFamily) }
  const panelRef = useCallback((el: HTMLElement | null) => { if (el && initialFamily) el.scrollIntoView?.({ behavior: 'smooth', block: 'start' }) }, [initialFamily])
  const [group, setGroup] = useState<ArsenalGroup | null>(null)
  const [filters, setFilters] = useState<ConquestFilters>({ belt: (MATRIX_BELTS as readonly string[]).includes(initialBelt ?? '') ? initialBelt as ConquestFilters['belt'] : 'toutes', state: 'toutes', preference: 'toutes' })
  const families = conquest(matrix, own)
  const reading = beltReading(families)
  const evaluated = families.reduce((s, f) => s + f.evaluated, 0), total = families.reduce((s, f) => s + f.total, 0), outside = families.reduce((s, f) => s + f.outside, 0)
  const rows = open ? filterRows(familyRows(matrix, open, { pending, errors }, own), filters) : []
  const label = open ? families.find((f) => f.family === open)!.label : ''

  return (
    <section id="conquete" data-home="conquete" aria-labelledby="conquete-title" className="carbon scroll-mt-24 min-w-0 rounded-3xl border border-line p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="conquete-title" className="font-fight text-4xl text-bone sm:text-5xl">Ma conquête technique</h2>
        <p className="text-sm text-ash">{evaluated} / {total} techniques évaluées{outside ? ` · dont ${outside} hors référentiel` : ''}</p>
      </div>
      <ul aria-label="Lecture des ceintures" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ash">
        {reading.belts.map((b) => (
          <li key={b.belt} className="flex items-center gap-1">
            <i aria-hidden="true" className={`inline-block h-1.5 w-5 rounded-full ${b.belt === 'noire' ? 'ring-1 ring-bone/60' : ''}`} style={{ backgroundColor: BELT_COLORS[b.belt] }} />
            <span><span className="text-bone">{BELT_LABELS[b.belt]}</span> {b.evaluated}/{b.total}</span>
          </li>))}
        <li className="flex items-center gap-1"><i aria-hidden="true" className="inline-block h-2 w-2 rounded-[2px] outline outline-1 outline-dashed outline-bone/70" /><span><span className="text-bone">Hors référentiel</span> {reading.outside} · sans grade</span></li>
      </ul>
      <p className="mt-1 text-[11px] text-ash">Dans chaque famille, les carrés sont rangés de la blanche à la noire ; le trait sous chaque carré indique le grade de la fiche (évaluées / fiches du référentiel).</p>
      <ul aria-label="Familles techniques" className="mt-4 space-y-2">
        {families.map((f) => (
          <li key={f.family}>
            <button type="button" aria-expanded={open === f.family} aria-label={`${f.label} : ${f.evaluated} sur ${f.total} évaluées${f.outside ? `, dont ${f.outside} hors référentiel` : ''}`}
              onClick={() => { setOpen(open === f.family ? null : f.family); setFilters({ belt: 'toutes', state: 'toutes', preference: 'toutes' }) }}
              className={`grid w-full grid-cols-[6.5rem_minmax(0,1fr)_3.5rem] items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition hover:border-gold/60 sm:grid-cols-[8rem_minmax(0,1fr)_4rem] ${open === f.family ? 'border-gold/70 bg-gold/10' : 'border-line'}`}>
              <span className="min-w-0 break-words text-[13px] font-semibold leading-tight text-bone sm:text-sm">{f.label}</span>
              <span className="flex flex-wrap gap-[3px]" aria-hidden="true">
                {f.squares.length || f.extras.length ? <>
                  {f.squares.map((s) => (
                    <span key={s.referenceId} data-belt={s.belt} className="flex flex-col gap-[2px]">
                      <span title={`${s.name} · ${FAIXA[s.belt]}${s.ecartee ? ' · écartée de l’arsenal' : ''}`} data-color={s.color} data-ecartee={s.ecartee || undefined}
                        className={`h-3 w-3 rounded-[2px] sm:h-3.5 sm:w-3.5 ${SQUARE[s.color]}`} />
                      <span className={`h-[2px] w-full rounded-full ${s.belt === 'noire' ? 'ring-1 ring-bone/60' : ''}`} style={{ backgroundColor: BELT_COLORS[s.belt] }} />
                    </span>
                  ))}
                  {f.extras.map((s) => (
                    <span key={s.techniqueId} title={`${s.name} · hors référentiel${s.ecartee ? ' · écartée de l’arsenal' : ''}`} data-color={s.color} data-ecartee={s.ecartee || undefined} data-outside
                      className={`h-3 w-3 rounded-[2px] outline outline-1 outline-offset-1 outline-dashed outline-bone/70 sm:h-3.5 sm:w-3.5 ${SQUARE[s.color]}`} />
                  ))}
                </> : <span className="text-xs text-ash">Aucune technique</span>}
              </span>
              <span className="text-right text-xs tabular-nums text-ash">{f.evaluated}/{f.total}{f.outside ? <span className="block text-[10px]">dont {f.outside} hors réf.</span> : null}</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ash" aria-label="Légende">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-emerald-500 align-middle" />≥ 4</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-amber-500 align-middle" />3 à &lt; 4</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-red-500 align-middle" />&lt; 3</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-stone-600/60 align-middle" />non évaluée</span>
        <span><i className={`mr-1 inline-block h-2.5 w-2.5 rounded-[2px] align-middle ${SQUARE.hachure}`} />écartée de l’arsenal (moyenne ≤ 3, préférence &lt; 2)</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-[2px] bg-emerald-500 align-middle outline outline-1 outline-offset-1 outline-dashed outline-bone/70" />contour pointillé : technique notée hors référentiel</span>
      </p>

      {open && (
        <div ref={panelRef} role="region" aria-label={`Famille ${label}`} className="mt-4 scroll-mt-24 rounded-2xl border border-gold/40 p-3 sm:p-4">
          <h3 className="font-display text-xl text-bone">{label} · toutes les techniques</h3>
          {(() => { const v = radar?.find((a) => a.family === open)?.value; return <p data-testid="family-radar-value" className="mt-1 text-sm text-ash">Moyenne de la famille (valeur du graphique) : <b className="text-gold-light">{v == null ? 'non évaluée' : `${v.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / 5`}</b></p> })()}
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
        <h3 className="font-semibold text-bone">Mon arsenal personnel <span className="font-normal text-ash">· {arsenal.evaluated} techniques notées</span></h3>
        <ul aria-label="Mon arsenal personnel" className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {ARSENAL_GROUPS.map((g) => (
            <li key={g}>
              <button type="button" aria-expanded={group === g} aria-label={`${ARSENAL_LABELS[g]} : ${arsenal[g].length}`} onClick={() => setGroup(group === g ? null : g)}
                className={`flex h-full w-full flex-col rounded-xl border p-2 text-left transition hover:border-gold/60 ${group === g ? 'border-gold/70 bg-gold/10' : 'border-line'}`}>
                <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gold">{ARSENAL_LABELS[g]}</span>
                <span className="font-fight text-2xl text-bone">{arsenal[g].length}</span>
                <span className="text-[10px] text-ash">{ARSENAL_RULES[g]}</span>
              </button>
            </li>
          ))}
        </ul>
        {group && (
          <div role="region" aria-label={ARSENAL_LABELS[group]} className="mt-3 rounded-2xl border border-gold/40 p-3 sm:p-4">
            <h4 className="font-display text-xl text-bone">{ARSENAL_LABELS[group]} · {arsenal[group].length}</h4>
            {arsenal[group].length ? <ul className="mt-2 divide-y divide-line">
              {arsenal[group].map((t) => (
                <li key={t.id} aria-label={t.name} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                  <span className="min-w-0 break-words text-bone">{t.name}</span>
                  <span className="text-ash">Efficacité {t.efficacy} · Facilité {t.ease} · Préférence {t.preference} · <b className="text-bone">{formatScore(t.score)}/5</b></span>
                  <Link to={`/capsule/${t.id}`} className="text-sm font-semibold text-gold-light underline-offset-4 hover:underline">Fiche</Link>
                </li>
              ))}
            </ul> : <p className="mt-2 text-sm text-ash">Aucune technique dans cette catégorie.</p>}
          </div>
        )}
      </div>
    </section>
  )
}
