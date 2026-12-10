import { describe, expect, it } from 'vitest'
import { describeRef, filterOptions, filterReferences, EMPTY_FILTERS, UNKNOWN } from '../referenceFilters'
import type { ReferenceTechnique } from '../../types'

const ref = (o: Partial<ReferenceTechnique>): ReferenceTechnique => ({
  id: o.name ?? 'x', name: 'x', aliases: [], category: null, technique_type: null, position_start: null, description: null,
  source_label: null, source_url: null, belt_level: null, created_at: '', canonical_key: null, kind: 'technique', family: null,
  family_status: null, position_end: null, gi: null, fundamental: null, pedagogical_step: null, source_family: null, ...o,
})
const rows = [
  ref({ name: 'Kimura depuis la garde fermée', family: 'Soumissions', belt_level: 'blanche', position_start: 'Garde fermée', source_family: 'Soumissions' }),
  ref({ name: 'La 50/50', family: 'Gardes', belt_level: 'violette', position_start: 'Jambes emmêlées', gi: 'both', fundamental: false }),
  ref({ name: 'Les cadres', kind: 'principe', belt_level: 'blanche', position_start: 'Contrôle latéral' }),
  ref({ name: 'Knee Shield', aliases: ['Z-Guard'], family: null, belt_level: null }),
]

describe('filterReferences', () => {
  it('sans filtre, renvoie tout', () => {
    expect(filterReferences(rows, EMPTY_FILTERS)).toHaveLength(4)
  })
  it('filtre par type, famille, grade, position, Gi/No-Gi et fondamental', () => {
    expect(filterReferences(rows, { ...EMPTY_FILTERS, kind: 'principe' }).map((r) => r.name)).toEqual(['Les cadres'])
    expect(filterReferences(rows, { ...EMPTY_FILTERS, family: 'Gardes' }).map((r) => r.name)).toEqual(['La 50/50'])
    expect(filterReferences(rows, { ...EMPTY_FILTERS, belt: 'blanche' })).toHaveLength(2)
    expect(filterReferences(rows, { ...EMPTY_FILTERS, position: 'Garde fermée' })).toHaveLength(1)
    expect(filterReferences(rows, { ...EMPTY_FILTERS, gi: 'both' })).toHaveLength(1)
    expect(filterReferences(rows, { ...EMPTY_FILTERS, fundamental: 'complementaire' })).toHaveLength(1)
  })
  it('permet de filtrer explicitement les valeurs inconnues', () => {
    expect(filterReferences(rows, { ...EMPTY_FILTERS, family: UNKNOWN }).map((r) => r.name)).toEqual(['Les cadres', 'Knee Shield'])
    expect(filterReferences(rows, { ...EMPTY_FILTERS, belt: UNKNOWN }).map((r) => r.name)).toEqual(['Knee Shield'])
    expect(filterReferences(rows, { ...EMPTY_FILTERS, gi: UNKNOWN })).toHaveLength(3)
    expect(filterReferences(rows, { ...EMPTY_FILTERS, fundamental: UNKNOWN })).toHaveLength(3)
  })
  it('recherche dans le nom et les alias, sans accents ni casse', () => {
    expect(filterReferences(rows, { ...EMPTY_FILTERS, q: 'z-guard' }).map((r) => r.name)).toEqual(['Knee Shield'])
    expect(filterReferences(rows, { ...EMPTY_FILTERS, q: 'GARDE FERMEE' })).toHaveLength(1)
  })
  it('propose uniquement les positions présentes, triées', () => {
    expect(filterOptions(rows).positions).toEqual(['Contrôle latéral', 'Garde fermée', 'Jambes emmêlées'])
  })
})

describe('describeRef', () => {
  it('affiche explicitement chaque classification inconnue', () => {
    const d = describeRef(rows[3])
    expect(d).toEqual({ family: 'Famille inconnue', grade: 'Grade inconnu', positions: 'Départ inconnu → arrivée inconnue', gi: 'Gi/No-Gi inconnu', fundamental: 'Fondamental ou complémentaire : inconnu', origin: 'Fiche ESGRIMA' })
  })
  it('affiche les valeurs connues et la famille à valider', () => {
    const d = describeRef({ ...rows[1], family_status: 'a_valider', pedagogical_step: 2, source_family: 'Contrôles', source_label: 'Base JJB' })
    expect(d.family).toBe('Gardes (à valider)')
    expect(d.grade).toBe('Violette · étape 2')
    expect(d.positions).toBe('Jambes emmêlées → arrivée inconnue')
    expect(d.gi).toBe('Gi et No-Gi')
    expect(d.fundamental).toBe('Complémentaire')
    expect(d.origin).toBe('Base JJB · Contrôles')
  })
  it('un principe n\'a pas de famille technique et n\'est pas évaluable', () => {
    expect(describeRef(rows[2]).family).toBe('Principe pédagogique · non évaluable')
  })
})

describe('describeRef — statuts de classification', () => {
  it('une famille argumentée s\'affiche sans réserve, une famille à valider avec réserve, Gi seul explicitement', () => {
    expect(describeRef({ ...rows[0], family_status: 'argumentee' }).family).toBe('Soumissions')
    expect(describeRef({ ...rows[0], family_status: 'arbitree' }).family).toBe('Soumissions')
    expect(describeRef({ ...rows[0], family_status: 'a_valider' }).family).toBe('Soumissions (à valider)')
    expect(describeRef({ ...rows[0], gi: 'gi' }).gi).toBe('Gi uniquement')
  })
})
