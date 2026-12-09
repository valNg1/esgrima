import { expect, it } from 'vitest'
import type { CrossRef, ReferenceTechnique } from '../types'
import { referenceCoverage } from './referenceCoverage'

it('compte chaque entrée du référentiel une seule fois par famille et position', () => {
  const refs = [
    { id: 'a', category: 'Garde', position_start: 'Assise' },
    { id: 'b', category: 'Garde', position_start: 'Fermée' },
  ] as ReferenceTechnique[]
  const links = [{ reference_id: 'a' }, { reference_id: 'a' }, { reference_id: 'supprimée' }] as CrossRef[]
  expect(referenceCoverage(refs, links)).toEqual({
    families: [{ name: 'Garde', matched: 1, total: 2 }],
    positions: [{ name: 'Assise', matched: 1, total: 1 }, { name: 'Fermée', matched: 0, total: 1 }],
  })
})
