/* ESG-0068 — Technical Fighter Matrix (remplace le spider chart, arbitrage PO du 10/12/2026).
   8 familles en lignes × 5 grades pédagogiques en colonnes. Chaque cellule : score /5 (une décimale) et couverture n/N, affichés
   séparément. Vert point fort (≥ 4), orange potentiel (3 à < 4), rouge point faible (< 3), gris non évalué ; non applicable si le référentiel est vide. */
import { SHORT_LABELS } from '../lib/families'
import { BELT_COLORS, BELT_LABELS, MATRIX_BELTS, cellLabel, formatScore, type Matrix, type MatrixBelt, type MatrixCell } from '../lib/matrix'

const STYLE: Record<MatrixCell['state'], string> = {
  fort: 'border-emerald-500/70 bg-emerald-500/25 text-emerald-100',
  intermediaire: 'border-amber-400/70 bg-amber-400/25 text-amber-100',
  ameliorer: 'border-red-500/70 bg-red-500/25 text-red-100',
  non_evalue: 'border-stone-500/60 bg-stone-500/20 text-stone-300',
  na: 'border-dashed border-line text-line',
}


export default function TechnicalMatrix({ matrix, onSelect, selected }: {
  matrix: Matrix
  onSelect: (family: string, belt: MatrixBelt) => void
  selected?: { family: string; belt: string } | null
}) {
  const families = [...new Set(matrix.cells.map((c) => c.family))]
  return (
    <div className="min-w-0">
      <table aria-label="Technical Fighter Matrix : score et couverture par famille et par grade" className="w-full table-fixed border-separate border-spacing-1 text-center">
        <thead>
          <tr>
            <th className="w-[5.6rem] sm:w-36"><span className="sr-only">Famille</span></th>
            {MATRIX_BELTS.map((b) => (
              <th key={b} scope="col" className="text-[9px] font-semibold uppercase tracking-normal text-ash sm:text-xs sm:tracking-wider">
                <span aria-hidden="true" className="mx-auto mb-0.5 block h-1.5 w-6 rounded-full border border-line" style={{ background: BELT_COLORS[b] }} /><span className="sr-only">{BELT_LABELS[b]}</span><span aria-hidden="true" className="sm:hidden">{BELT_LABELS[b].slice(0, 3)}.</span><span aria-hidden="true" className="hidden sm:inline">{BELT_LABELS[b]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {families.map((family) => (
            <tr key={family}>
              <th scope="row" className="truncate pr-1 text-left text-xs font-semibold text-bone sm:text-sm" title={family}>{SHORT_LABELS[family as keyof typeof SHORT_LABELS] ?? family}</th>
              {MATRIX_BELTS.map((belt) => {
                const c = matrix.cells.find((x) => x.family === family && x.belt === belt)!
                const label = cellLabel(c)
                const isSelected = selected?.family === family && selected?.belt === belt
                if (c.state === 'na') return <td key={belt} role="gridcell" aria-label={label} className={`h-11 rounded-lg border text-xs sm:h-12 ${STYLE.na}`}>—</td>
                return (
                  <td key={belt} role="gridcell" className="p-0">
                    <button type="button" aria-label={label} aria-pressed={isSelected} data-state={c.state} onClick={() => onSelect(family, belt)}
                      className={`flex h-11 w-full flex-col items-center justify-center rounded-lg border leading-none transition hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold sm:h-12 ${STYLE[c.state]} ${isSelected ? 'ring-2 ring-gold' : ''}`}>
                      <span className="font-fight text-base sm:text-lg">{c.score == null ? '·' : formatScore(c.score)}</span>
                      <span className="mt-0.5 text-[9px] opacity-80 sm:text-[10px]">{c.coverage.n}/{c.coverage.N}</span>
                    </button>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-ash" aria-label="Légende de la matrice">
        {([['fort', 'Point fort (≥ 4)'], ['intermediaire', 'Potentiel (3 à < 4)'], ['ameliorer', 'Point faible (< 3)'], ['non_evalue', 'Non évalué'], ['na', 'Non applicable']] as const).map(([k, t]) => (
          <li key={k} className="flex items-center gap-1"><span aria-hidden="true" className={`inline-block h-3 w-3 rounded border ${STYLE[k]}`} />{t}</li>
        ))}
        <li>Score /5 en haut, couverture n/N en bas.</li>
      </ul>
    </div>
  )
}
