import { describe, it, expect } from 'vitest'
import { STAR_LABELS, feelingFromRating, experienceDisplay } from '../ratings'
import { experience } from '../../test/fixtures'

describe('ratings', () => {
  it('5 niveaux de ressenti, libellés façon avis', () => {
    expect(STAR_LABELS).toEqual(['Très difficile', 'Difficile', 'Mitigé', 'Réussi', 'Excellent'])
  })
  it('déduit le ressenti historique pour compatibilité (pas de nouvelle note inventée)', () => {
    expect([1, 2, 3, 4, 5].map(feelingFromRating)).toEqual(['difficulte', 'difficulte', 'partiel', 'reussi', 'reussi'])
  })
  it('affiche les étoiles quand elles existent, sinon le ressenti historique tel quel', () => {
    expect(experienceDisplay(experience({ id: 'a', technique_id: 't', rating: 4 }))).toEqual({ kind: 'stars', stars: 4, label: 'Réussi' })
    expect(experienceDisplay(experience({ id: 'b', technique_id: 't', rating: null, feeling: 'partiel' }))).toEqual({ kind: 'legacy', label: 'En partie', symbol: '≈' })
  })
})
