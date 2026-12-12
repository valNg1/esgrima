/* ESG-0064 / ESG-0065 / ESG-0066 — Matrice de compétences (arbitrage PO du 10/12/2026).
   Score d'une technique = (efficacité + facilité + préférence) / 3, à pondération égale, uniquement si les trois notes existent.
   Classement sur la valeur non arrondie (scoring PO du 12/12/2026, partout) : < 3 point faible, ≥ 3 et < 4 potentiel, ≥ 4 point fort.
   Affichage à une décimale.
   Une cellule famille × grade agrège les fiches distinctes du référentiel ; n'y comptent que les techniques personnelles reliées
   par une correspondance « identique » ou « variante ». Non évalué (n = 0) ≠ non applicable (N = 0) ≠ zéro.
   Les badges, stripes et statuts (ESG-0059) ne sont pas modifiés. */
import type { CrossRef, ReferenceTechnique, TechniqueAssessment } from '../types'
import { MAIN_FAMILIES, type MainFamily } from './families'

export const MATRIX_BELTS = ['blanche', 'bleue', 'violette', 'marron', 'noire'] as const
export type MatrixBelt = (typeof MATRIX_BELTS)[number]
export const BELT_COLORS: Record<MatrixBelt, string> = { blanche: '#f5f1e8', bleue: '#2563eb', violette: '#7c3aed', marron: '#7c4a1e', noire: '#111111' }
export const FAIXA: Record<MatrixBelt, string> = { blanche: 'Faixa Branca', bleue: 'Faixa Azul', violette: 'Faixa Roxa', marron: 'Faixa Marrom', noire: 'Faixa Preta' }
export const BELT_LABELS: Record<MatrixBelt, string> = { blanche: 'Blanche', bleue: 'Bleue', violette: 'Violette', marron: 'Marron', noire: 'Noire' }

export type Tier = 'fort' | 'intermediaire' | 'ameliorer'
export const TIER_LABELS: Record<Tier, string> = { fort: 'Point fort', intermediaire: 'Potentiel', ameliorer: 'Point faible' }
const MATRIX_AXES = [['efficacy', 'efficacité'], ['ease', 'facilité'], ['preference', 'préférence']] as const

type Scored = Pick<TechniqueAssessment, 'efficacy' | 'ease' | 'preference'>
export function matrixScore(a: Partial<Scored> | undefined): number | null {
  const values = MATRIX_AXES.map(([k]) => a?.[k] ?? null)
  return values.every((v) => v != null) ? (values as number[]).reduce((s, v) => s + v, 0) / 3 : null
}
export const missingAxes = (a: Partial<Scored> | undefined) => MATRIX_AXES.filter(([k]) => a?.[k] == null).map(([, label]) => label)
export const tierOf = (score: number): Tier => (score >= 4 ? 'fort' : score >= 3 ? 'intermediaire' : 'ameliorer')
/** Règle d'exclusion de l'arsenal (PO, conservée séparément du scoring) : moyenne ≤ 3 et préférence < 2. */
export const isEcartee = (score: number | null, preference: number | null | undefined) => score != null && preference != null && score <= 3 && preference < 2

/* Recette PO ESG-0068 du 11/12/2026, précisée par le PO le même jour : classement par technique sur la moyenne des trois critères
   (seuils inchangés). Une technique faible dont la préférence est < 2 n'est jamais proposée comme axe d'amélioration :
   elle reste dans l'arsenal, classée « hors axes ». Aucun classement sans les trois notes. */
export const PREFERENCE_AXIS_MIN = 2
export type TechniqueTier = Tier | 'hors_axes'
export const TECHNIQUE_TIER_LABELS: Record<TechniqueTier, string> = { ...TIER_LABELS, hors_axes: 'Écartée de l’arsenal (préférence < 2)' }
export function techniqueTier(a: Partial<Scored> | undefined): TechniqueTier | null {
  const score = matrixScore(a)
  if (score == null) return null
  return isEcartee(score, a?.preference) ? 'hors_axes' : tierOf(score)
}
export const MATRIX_CRITERIA = [
  { key: 'efficacy', label: 'Efficacité', levels: ['Inefficace', 'Peu efficace', 'Moyennement efficace', 'Efficace', 'Très efficace'] },
  { key: 'ease', label: 'Facilité', levels: ['Très difficile à placer', 'Difficile à placer', 'Moyennement facile', 'Facile à placer', 'Très facile à placer'] },
  { key: 'preference', label: 'Préférence', levels: ['Je ne l’utilise jamais', 'Je l’utilise rarement', 'Je l’utilise parfois', 'Je l’utilise souvent', 'Ma technique favorite'] },
] as const
export type MatrixCriterion = (typeof MATRIX_CRITERIA)[number]['key']
export const formatScore = (n: number) => n.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

type Known = { id: string; name: string }
export interface LinkedTechnique { technique: Known; assessment?: TechniqueAssessment; score: number | null; missing: string[] }
export interface MatrixReference { reference: ReferenceTechnique; linked: LinkedTechnique[]; score: number | null; missing: string[]; state: 'evalue' | 'incomplet' | 'non_evalue' }
export interface MatrixCell {
  family: MainFamily; belt: MatrixBelt; references: MatrixReference[]
  score: number | null; coverage: { n: number; N: number }; state: 'na' | 'non_evalue' | Tier
}
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null)
const EVALUATING: CrossRef['relation'][] = ['identique', 'variante']

export function buildMatrix(i: { references: ReferenceTechnique[]; crossRefs: CrossRef[]; assessments: TechniqueAssessment[]; techniques: Known[] }) {
  const byId = new Map(i.references.map((r) => [r.id, r]))
  const techniques = new Map(i.techniques.map((t) => [t.id, t]))
  const assessments = new Map(i.assessments.map((x) => [x.technique_id, x]))
  const placeable = (r: ReferenceTechnique | undefined): r is ReferenceTechnique =>
    !!r && r.kind !== 'principe' && r.evaluable !== false && MAIN_FAMILIES.includes(r.family as MainFamily) && MATRIX_BELTS.includes(r.belt_level as MatrixBelt)

  const linkedTo = new Map<string, LinkedTechnique[]>()
  const placed = new Set<string>()
  for (const link of i.crossRefs) {
    const technique = techniques.get(link.technique_id)
    if (!technique || !EVALUATING.includes(link.relation)) continue
    const target = byId.get(link.reference_id)
    const ids = placeable(target) ? [target.id] : (byId.get(link.reference_id)?.same_technique_ids ?? []).filter((id) => placeable(byId.get(id)))
    for (const id of ids) {
      const assessment = assessments.get(technique.id)
      const list = linkedTo.get(id) ?? []
      if (!list.some((l) => l.technique.id === technique.id)) list.push({ technique, assessment, score: matrixScore(assessment), missing: missingAxes(assessment) })
      linkedTo.set(id, list)
      placed.add(technique.id)
    }
  }

  const cells: MatrixCell[] = []
  for (const family of MAIN_FAMILIES) for (const belt of MATRIX_BELTS) {
    const references = i.references.filter((r) => placeable(r) && r.family === family && r.belt_level === belt).map((reference): MatrixReference => {
      const linked = linkedTo.get(reference.id) ?? []
      const score = mean(linked.flatMap((l) => (l.score == null ? [] : [l.score])))
      return { reference, linked, score, missing: score == null ? [...new Set(linked.flatMap((l) => l.missing))] : [], state: score != null ? 'evalue' : linked.length ? 'incomplet' : 'non_evalue' }
    }).sort((x, y) => (y.score ?? -1) - (x.score ?? -1) || x.reference.name.localeCompare(y.reference.name, 'fr'))
    const scores = references.flatMap((r) => (r.score == null ? [] : [r.score]))
    const score = mean(scores)
    cells.push({ family, belt, references, score, coverage: { n: scores.length, N: references.length },
      state: references.length === 0 ? 'na' : score == null ? 'non_evalue' : tierOf(score) })
  }
  const byBelt = MATRIX_BELTS.map((belt) => {
    const row = cells.filter((c) => c.belt === belt)
    return { belt, n: row.reduce((s, c) => s + c.coverage.n, 0), N: row.reduce((s, c) => s + c.coverage.N, 0) }
  })
  const outside = i.techniques.filter((t) => !placed.has(t.id))
  return { cells, byBelt, outside }
}
export type Matrix = ReturnType<typeof buildMatrix>

/** Niveau technique estimé, descriptif : premier programme du référentiel non entièrement couvert. N'attribue aucun grade. */
export function technicalLevel(byBelt: Matrix['byBelt']) {
  const open = byBelt.filter((b) => b.N > 0)
  return open.find((b) => b.n < b.N) ?? open[open.length - 1] ?? null
}

/** ESG-0065 : audit des notes réellement présentes ; rien n'est converti ni inventé. */
export function assessmentAudit(rows: TechniqueAssessment[]) {
  return {
    total: rows.length,
    complete: rows.filter((r) => matrixScore(r) != null).length,
    missingPreference: rows.filter((r) => r.preference == null).length,
    missingEase: rows.filter((r) => r.ease == null).length,
    legacyDifficulty: rows.filter((r) => r.ease == null && r.difficulty != null).length,
  }
}

export const DECLARED_TO_MATRIX: Record<'white' | 'blue' | 'purple' | 'brown' | 'black', MatrixBelt> = { white: 'blanche', blue: 'bleue', purple: 'violette', brown: 'marron', black: 'noire' }

export function cellLabel(c: MatrixCell) {
  const where = `${c.family} · ${BELT_LABELS[c.belt]}`
  if (c.state === 'na') return `${where} : non applicable`
  const cover = `couverture ${c.coverage.n} sur ${c.coverage.N}`
  return c.score == null ? `${where} : non évalué, ${cover}` : `${where} : score ${formatScore(c.score)} sur 5, ${TIER_LABELS[c.state as keyof typeof TIER_LABELS].toLowerCase()}, ${cover}`
}
