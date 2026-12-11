import StarRating from './StarRating'
import { MATRIX_CRITERIA, TECHNIQUE_TIER_LABELS, formatScore, type MatrixCriterion, type TechniqueTier } from '../lib/matrix'

export interface CellTechniqueRow {
  key: string
  name: string
  referenceName: string
  linked: boolean
  values: Partial<Record<MatrixCriterion, number | null>>
  score: number | null
  tier: TechniqueTier | null
  missing: string[]
  busy?: boolean
  error?: string | null
  referenceId?: string
  family?: string
  belt?: string
}

const TIER_STYLE: Record<TechniqueTier, string> = {
  fort: 'bg-emerald-400/15 text-emerald-300', intermediaire: 'bg-amber-400/15 text-amber-300',
  ameliorer: 'bg-red-400/15 text-red-300', hors_axes: 'border border-line text-ash',
}

export default function CellTechniqueList({ rows, onRate }: { rows: CellTechniqueRow[]; onRate: (row: CellTechniqueRow, field: MatrixCriterion, value: number) => void }) {
  return (
    <ul aria-label="Techniques de la cellule" className="mt-2 divide-y divide-line">
      {rows.map((row) => (
        <li key={row.key} aria-label={row.name} aria-busy={row.busy || undefined} className="flex flex-col gap-2 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="min-w-0 break-words font-semibold text-bone">{row.name}
              {row.linked && row.referenceName !== row.name && <span className="font-normal text-ash"> · référentiel : {row.referenceName}</span>}</span>
            {row.score != null && row.tier
              ? <span className={`w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${TIER_STYLE[row.tier]}`}>{formatScore(row.score)}/5 · {TECHNIQUE_TIER_LABELS[row.tier].toLowerCase()}</span>
              : <span className="text-xs text-ash">{row.linked ? `À compléter : ${row.missing.join(', ')}` : 'Ajoutée à tes techniques à la première note'}</span>}
          </div>
          <div className="grid gap-1 sm:grid-cols-3">
            {MATRIX_CRITERIA.map((c) => (
              <div key={c.key} className="flex items-center justify-between gap-2 sm:flex-col sm:items-start">
                <span className="text-sm text-ash">{c.label}</span>
                <StarRating value={row.values[c.key] ?? null} label={c.label} labels={c.levels} size="sm" onChange={(n) => { if (!row.busy) onRate(row, c.key, n) }} />
              </div>
            ))}
          </div>
          {row.error && <p role="alert" className="text-sm text-red-400">{row.error}</p>}
        </li>
      ))}
    </ul>
  )
}
