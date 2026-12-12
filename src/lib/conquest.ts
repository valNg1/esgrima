/* ESG-0102 — Ma conquête technique (ordre PO du 11/12/2026, section 5 ; scoring PO du 12/12/2026). Moteur ESG-0068 conservé :
   la couleur d'un carré suit le score de la fiche dans la matrice (moyenne efficacité, facilité, préférence) : vert ≥ 4,
   orange ≥ 3 et < 4, rouge < 3, gris non évaluée. Règle d'exclusion conservée séparément : une fiche est « écartée de
   l'arsenal » quand son score est ≤ 3 et que la préférence des techniques reliées est < 2 : carré hachuré, quelle que soit sa note.
   Contrôle UAT PO du 12/12/2026 : chaque famille montre aussi, contour pointillé, les techniques personnelles notées qui ne sont
   rattachées à aucune fiche du référentiel (même règle de couleur), pour que la conquête reflète toutes les évaluations.
   Aucune donnée n'est modifiée. */
import type { CellTechniqueRow } from '../components/CellTechniqueList'
import type { TechniqueAssessment } from '../types'
import { MAIN_FAMILIES, SHORT_LABELS, type MainFamily } from './families'
import { MATRIX_BELTS, isEcartee, matrixScore, missingAxes, techniqueTier, tierOf, type Matrix, type MatrixBelt } from './matrix'

export type SquareColor = 'vert' | 'orange' | 'rouge' | 'gris' | 'hachure'
const COLOR: Record<string, SquareColor> = { fort: 'vert', intermediaire: 'orange', ameliorer: 'rouge' }
export interface Square { referenceId: string; name: string; belt: MatrixBelt; score: number | null; color: SquareColor; ecartee: boolean }

const preferenceOf = (linked: Matrix['cells'][number]['references'][number]['linked']) => {
  const values = linked.flatMap((l) => (l.assessment?.preference != null ? [l.assessment.preference] : []))
  return values.length ? Math.max(...values) : null
}

export interface OutsideSquare { techniqueId: string; name: string; score: number; color: SquareColor; ecartee: boolean }
type Own = { techniques: { id: string; name: string; category?: string | null }[]; assessments: TechniqueAssessment[] }

/** Techniques personnelles notées (au moins une note) qui ne sont rattachées à aucune fiche placée de la matrice. */
function outsideOf(matrix: Matrix, family: MainFamily, own?: Own) {
  if (!own) return []
  const placed = new Set(matrix.cells.flatMap((c) => c.references.flatMap((r) => r.linked.map((l) => l.technique.id))))
  const byId = new Map(own.assessments.map((a) => [a.technique_id, a]))
  return own.techniques.filter((t) => t.category === family && !placed.has(t.id) && byId.has(t.id)).map((t) => ({ t, a: byId.get(t.id)! }))
}

export function conquest(matrix: Matrix, own?: Own) {
  return MAIN_FAMILIES.map((family) => {
    const squares: Square[] = MATRIX_BELTS.flatMap((belt) => matrix.cells.find((c) => c.family === family && c.belt === belt)!.references
      .map((r) => {
        const pref = preferenceOf(r.linked)
        const ecartee = isEcartee(r.score, pref)
        return { referenceId: r.reference.id, name: r.reference.name, belt, score: r.score, color: r.score == null ? 'gris' as const : ecartee ? 'hachure' as const : COLOR[tierOf(r.score)], ecartee }
      }))
    const extras: OutsideSquare[] = outsideOf(matrix, family, own).flatMap(({ t, a }) => {
      const score = matrixScore(a)
      if (score == null) return []
      const ecartee = isEcartee(score, a.preference)
      return [{ techniqueId: t.id, name: t.name, score, color: ecartee ? 'hachure' as const : COLOR[tierOf(score)], ecartee }]
    })
    return { family, label: SHORT_LABELS[family], squares, extras, outside: extras.length,
      total: squares.length + extras.length, evaluated: squares.filter((s) => s.score != null).length + extras.length }
  })
}

/** Arbitrage UAT PO du 12/12 : barre de lecture des cinq ceintures, calculée à partir des mêmes carrés que la conquête.
    Les techniques hors référentiel n'ont pas de grade : elles sont comptées à part. */
export function beltReading(families: ReturnType<typeof conquest>) {
  const squares = families.flatMap((f) => f.squares)
  return { belts: MATRIX_BELTS.map((belt) => { const list = squares.filter((s) => s.belt === belt)
    return { belt, total: list.length, evaluated: list.filter((s) => s.score != null).length } }),
  outside: families.reduce((n, f) => n + f.outside, 0) }
}

export type EvalState = 'evaluee' | 'incomplete' | 'non_evaluee'
export interface ConquestRow extends CellTechniqueRow { belt: MatrixBelt; preference: number | null; evalState: EvalState; outside?: boolean }

export function familyRows(matrix: Matrix, family: MainFamily, s: { pending: Record<string, boolean>; errors: Record<string, string | null> }, own?: Own): ConquestRow[] {
  const linkedRows: ConquestRow[] = [], openRows: ConquestRow[] = [], seen = new Set<string>()
  for (const belt of MATRIX_BELTS) {
    for (const r of matrix.cells.find((c) => c.family === family && c.belt === belt)!.references) {
      if (!r.linked.length) {
        const key = `ref:${r.reference.id}`
        openRows.push({ key, name: r.reference.name, referenceName: r.reference.name, linked: false, values: {}, score: null, tier: null, missing: [],
          busy: s.pending[key], error: s.errors[key], referenceId: r.reference.id, family, belt, preference: null, evalState: 'non_evaluee' })
      }
      for (const l of r.linked) {
        if (seen.has(l.technique.id)) continue
        seen.add(l.technique.id)
        const a = l.assessment, key = `tech:${l.technique.id}`
        const values = { efficacy: a?.efficacy ?? null, ease: a?.ease ?? null, preference: a?.preference ?? null }
        const score = matrixScore(a)
        linkedRows.push({ key, name: l.technique.name, referenceName: r.reference.name, linked: true, values, score, tier: techniqueTier(a), missing: missingAxes(a),
          busy: s.pending[key], error: s.errors[key], referenceId: r.reference.id, family, belt, preference: values.preference,
          evalState: score != null ? 'evaluee' : Object.values(values).some((v) => v != null) ? 'incomplete' : 'non_evaluee' })
      }
    }
  }
  const outsideRows: ConquestRow[] = outsideOf(matrix, family, own).map(({ t, a }) => {
    const key = `tech:${t.id}`
    const values = { efficacy: a.efficacy ?? null, ease: a.ease ?? null, preference: a.preference ?? null }
    const score = matrixScore(a)
    return { key, name: t.name, referenceName: 'hors référentiel', linked: true, values, score, tier: techniqueTier(a), missing: missingAxes(a),
      busy: s.pending[key], error: s.errors[key], family, belt: 'blanche' as MatrixBelt, preference: values.preference, outside: true,
      evalState: score != null ? 'evaluee' : 'incomplete' }
  })
  return [...linkedRows, ...openRows, ...outsideRows]
}

export interface ConquestFilters { belt: MatrixBelt | 'toutes'; state: EvalState | 'toutes'; preference: 'toutes' | 'favorites' | 'neutres' | 'faibles' | 'non_notee' }
export const PREFERENCE_FILTERS: { value: ConquestFilters['preference']; label: string }[] = [
  { value: 'toutes', label: 'Toutes' }, { value: 'favorites', label: 'Favorites (≥ 4)' }, { value: 'neutres', label: 'Neutres (2–3)' },
  { value: 'faibles', label: 'Peu appréciées (< 2)' }, { value: 'non_notee', label: 'Non notée' },
]
export function filterRows<T extends ConquestRow>(rows: T[], f: ConquestFilters): T[] {
  return rows.filter((r) => (f.belt === 'toutes' || (!r.outside && r.belt === f.belt)) && (f.state === 'toutes' || r.evalState === f.state) && (
    f.preference === 'toutes' ? true : f.preference === 'non_notee' ? r.preference == null : r.preference == null ? false
      : f.preference === 'favorites' ? r.preference >= 4 : f.preference === 'faibles' ? r.preference < 2 : r.preference >= 2 && r.preference <= 3))
}
