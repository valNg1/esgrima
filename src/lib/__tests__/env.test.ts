import { describe, it, expect } from 'vitest'
import { includeTestContent, visibleGifts } from '../env'
import { gift } from '../../test/fixtures'

describe('DEC-014 — contenus de test', () => {
  it('jamais sur le domaine de production', () => {
    expect(includeTestContent('esgrima.everboarding.fr')).toBe(false)
  })
  it('visibles en recette (preview Vercel) et en local', () => {
    expect(includeTestContent('esgrima-git-recette-hazumi1.vercel.app')).toBe(true)
    expect(includeTestContent('localhost')).toBe(true)
  })
  it('filtre les contenus de test en production', () => {
    const list = [gift({ id: 'a', title: 'A' }), gift({ id: 't', title: '[TEST]', is_test: true })]
    expect(visibleGifts(list, 'esgrima.everboarding.fr').map((g) => g.id)).toEqual(['a'])
    expect(visibleGifts(list, 'localhost')).toHaveLength(2)
  })
})
