// ESG-0064 / ESG-0065 / ESG-0066 — Matrice de compétences : score = (efficacité + facilité + préférence) / 3, à pondération égale.
import { describe, expect, it } from 'vitest'
import { assessmentAudit, buildMatrix, formatScore, matrixScore, MATRIX_BELTS, technicalLevel, techniqueTier, TECHNIQUE_TIER_LABELS, TIER_LABELS, isEcartee, tierOf } from '../matrix'
import { MAIN_FAMILIES } from '../families'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment } from '../../types'

const ref = (o: Partial<ReferenceTechnique>): ReferenceTechnique => ({
  id: o.id ?? 'r', name: o.id ?? 'r', aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null,
  source_url: null, belt_level: null, created_at: '', kind: 'technique', family: null, ...o,
})
const a = (technique_id: string, efficacy: number | null, ease: number | null, preference: number | null, extra: Partial<TechniqueAssessment> = {}): TechniqueAssessment =>
  ({ user_id: 'u1', technique_id, efficacy, ease, preference, difficulty: null, experience: null, updated_at: '', ...extra })
const link = (technique_id: string, reference_id: string, relation: CrossRef['relation'] = 'identique'): CrossRef =>
  ({ id: `${technique_id}-${reference_id}`, owner_id: 'u1', technique_id, reference_id, relation, note: null, created_at: '' })

describe('matrixScore', () => {
  it('moyenne à pondération égale de l\'efficacité, de la facilité et de la préférence', () => {
    expect(matrixScore(a('t', 5, 4, 3))).toBe(4)
    expect(matrixScore(a('t', 4, 4, 5))).toBeCloseTo(13 / 3)
  })
  it('n\'invente jamais une note manquante : score absent si une des trois manque', () => {
    expect(matrixScore(a('t', 5, null, 4))).toBeNull()
    expect(matrixScore(a('t', 5, 4, null))).toBeNull()
    expect(matrixScore(undefined)).toBeNull()
  })
  it('ne convertit pas l\'ancienne difficulté en facilité', () => {
    expect(matrixScore(a('t', 4, null, 4, { difficulty: 2 }))).toBeNull()
  })
  it('n\'utilise pas l\'expérience (axe des badges, hors matrice)', () => {
    expect(matrixScore(a('t', 3, 3, 3, { experience: 5 }))).toBe(3)
  })
})

describe('tierOf et formatScore', () => {
  it('scoring PO du 12/12 : < 3 point faible, ≥ 3 et < 4 potentiel, ≥ 4 point fort, comparé avant arrondi', () => {
    expect(tierOf(4)).toBe('fort')
    expect(tierOf(3)).toBe('intermediaire')
    expect(tierOf(2.9999)).toBe('ameliorer')
    expect(tierOf(3.98)).toBe('intermediaire')
    expect(tierOf(11 / 3)).toBe('intermediaire')
    expect(TIER_LABELS).toEqual({ fort: 'Point fort', intermediaire: 'Potentiel', ameliorer: 'Point faible' })
    expect(formatScore(3.98)).toBe('4,0')
    expect(formatScore(13 / 3)).toBe('4,3')
  })
})

describe('buildMatrix', () => {
  const refs = [
    ref({ id: 'k-gf', family: 'Soumissions', belt_level: 'blanche' }),
    ref({ id: 'k-cl', family: 'Soumissions', belt_level: 'blanche' }),
    ref({ id: 'tri', family: 'Soumissions', belt_level: 'blanche' }),
    ref({ id: 'gogo', family: 'Soumissions', belt_level: 'marron' }),
    ref({ id: 'dlr', family: 'Gardes', belt_level: 'bleue' }),
    ref({ id: 'kimura-hist', family: 'Soumissions', belt_level: null, same_technique_ids: ['k-gf', 'k-cl'] }),
    ref({ id: 'dogfight', family: null, belt_level: null }),
    ref({ id: 'cadres', kind: 'principe', belt_level: 'blanche' }),
  ]
  const techniques = [{ id: 't-kim', name: 'Kimura' }, { id: 't-tri', name: 'Triangle' }, { id: 't-dlr', name: 'DLR' }, { id: 't-dog', name: 'Dogfight' }, { id: 't-free', name: 'Paper cut' }]
  const m = buildMatrix({
    references: refs, techniques,
    crossRefs: [link('t-kim', 'kimura-hist'), link('t-tri', 'tri', 'variante'), link('t-dlr', 'dlr'), link('t-dog', 'dogfight'), link('t-free', 'gogo', 'liee')],
    assessments: [a('t-kim', 5, 4, 5), a('t-tri', 3, 2, 4), a('t-dlr', 4, null, 5)],
  })
  const cell = (f: string, b: string) => m.cells.find((c) => c.family === f && c.belt === b)!

  it('construit 8 familles × 5 grades', () => {
    expect(m.cells).toHaveLength(MAIN_FAMILIES.length * MATRIX_BELTS.length)
  })
  it('une fiche historique « même technique » évalue ses déclinaisons, sans doublon', () => {
    const c = cell('Soumissions', 'blanche')
    expect(c.coverage).toEqual({ n: 3, N: 3 })
    expect(c.references.find((r) => r.reference.id === 'k-gf')?.score).toBeCloseTo(14 / 3)
  })
  it('score de cellule = moyenne des techniques distinctes évaluées, distinct de la couverture', () => {
    const c = cell('Soumissions', 'blanche')
    expect(c.score).toBeCloseTo((14 / 3 + 14 / 3 + 3) / 3)
    expect(c.state).toBe('fort')
  })
  it('non évalué ≠ zéro ; non applicable quand le référentiel est vide', () => {
    expect(cell('Gardes', 'bleue')).toMatchObject({ state: 'non_evalue', score: null, coverage: { n: 0, N: 1 } })
    expect(cell('Gardes', 'bleue').references[0].state).toBe('incomplet')
    expect(cell('Gardes', 'bleue').references[0].missing).toEqual(['facilité'])
    expect(cell('Soumissions', 'noire')).toMatchObject({ state: 'na', coverage: { n: 0, N: 0 } })
  })
  it('une relation « liée » ne vaut pas évaluation de la fiche', () => {
    expect(cell('Soumissions', 'marron').coverage).toEqual({ n: 0, N: 1 })
  })
  it('exclut les principes et liste les techniques hors matrice', () => {
    expect(m.cells.flatMap((c) => c.references).some((r) => r.reference.id === 'cadres')).toBe(false)
    expect(m.outside.map((t) => t.name).sort()).toEqual(['Dogfight', 'Paper cut'])
  })
  it('couverture par grade et niveau technique estimé descriptif (programme en cours)', () => {
    expect(m.byBelt.find((b) => b.belt === 'blanche')).toEqual({ belt: 'blanche', n: 3, N: 3 })
    expect(technicalLevel(m.byBelt)).toEqual({ belt: 'bleue', n: 0, N: 1 })
  })
})

describe('assessmentAudit (ESG-0065)', () => {
  it('compte les notes complètes, la préférence manquante et la difficulté non convertie', () => {
    expect(assessmentAudit([a('1', 4, 4, 4), a('2', 4, 4, null), a('3', 4, null, 3, { difficulty: 2 })])).toEqual({ total: 3, complete: 1, missingPreference: 1, missingEase: 1, legacyDifficulty: 1 })
  })
})

describe('techniqueTier (ESG-0068, scoring PO du 12/12/2026)', () => {
  it('classe chaque technique sur la moyenne des trois critères avec les seuils du PO', () => {
    expect(techniqueTier(a('1', 4, 4, 4))).toBe('fort')
    expect(techniqueTier(a('2', 4, 4, 3))).toBe('intermediaire')
    expect(techniqueTier(a('3', 3, 3, 3))).toBe('intermediaire')
    expect(techniqueTier(a('4', 2, 3, 2))).toBe('ameliorer')
  })
  it('règle d’exclusion conservée séparément : moyenne ≤ 3 et préférence < 2 = écartée de l’arsenal', () => {
    expect(isEcartee(3, 1)).toBe(true)
    expect(isEcartee(3.0001, 1)).toBe(false)
    expect(isEcartee(2, 2)).toBe(false)
    expect(techniqueTier(a('5', 4, 4, 1))).toBe('hors_axes')
    expect(techniqueTier(a('6', 5, 5, 1))).toBe('intermediaire')
    expect(TECHNIQUE_TIER_LABELS.hors_axes).toMatch(/écartée de l’arsenal/i)
  })
  it('aucune classification sans les trois notes : jamais de niveau attribué automatiquement', () => {
    expect(techniqueTier(a('7', 1, null, 1))).toBeNull()
    expect(techniqueTier(undefined)).toBeNull()
  })
})
