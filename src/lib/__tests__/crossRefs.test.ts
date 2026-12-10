import { describe, it, expect } from 'vitest'
import { normalizeName, suggestReferences, crossRefIndex } from '../crossRefs'
import { tech, ref } from '../../test/fixtures'

describe('normalizeName', () => {
  it('supprime accents, casse et ponctuation', () => {
    expect(normalizeName('  Clé de BRAS (Armbar)! ')).toBe('cle de bras armbar')
  })
})

describe('suggestReferences', () => {
  const refs = [
    ref({ id: 'r1', name: 'Juji gatame', aliases: ['Armbar', 'Clé de bras'] }),
    ref({ id: 'r2', name: 'Kimura', aliases: ['Ude garami inversé'] }),
    ref({ id: 'r3', name: 'Triangle', aliases: ['Sankaku jime'] }),
  ]
  it('trouve par alias en ignorant accents et casse', () => {
    const s = suggestReferences(tech({ id: 't', name: 'ARMBAR depuis la garde' }), refs)
    expect(s[0].reference.id).toBe('r1')
  })
  it('classe par score décroissant et exclut les références déjà liées', () => {
    const s = suggestReferences(tech({ id: 't', name: 'Kimura' }), refs, ['r2'])
    expect(s.find((x) => x.reference.id === 'r2')).toBeUndefined()
  })
  it('ESG-0063 : ne propose jamais un principe pédagogique (non évaluable)', () => {
    const withPrinciple = [...refs, ref({ id: 'p1', name: 'Le sous-crochet (underhook)', aliases: ['Underhook'], kind: 'principe' })]
    expect(suggestReferences(tech({ id: 't', name: 'Underhook' }), withPrinciple)).toEqual([])
  })
  it('retourne une liste vide sans correspondance', () => {
    expect(suggestReferences(tech({ id: 't', name: 'Berimbolo' }), refs)).toEqual([])
  })
})

describe('crossRefIndex', () => {
  it('indexe dans les deux sens', () => {
    const idx = crossRefIndex([
      { id: 'c1', owner_id: 'u', technique_id: 't1', reference_id: 'r1', relation: 'identique', note: null, created_at: '' },
      { id: 'c2', owner_id: 'u', technique_id: 't2', reference_id: 'r1', relation: 'variante', note: null, created_at: '' },
    ])
    expect(idx.byTechnique.get('t1')).toHaveLength(1)
    expect(idx.byReference.get('r1')).toHaveLength(2)
    expect(idx.byReference.get('rx')).toBeUndefined()
  })
})
