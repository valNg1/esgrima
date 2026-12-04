import { describe, it, expect } from 'vitest'
import { filterTechniques, techniqueFacets, masteryLabel } from '../library'
import { tech } from '../../test/fixtures'

const list = [
  tech({ id: '1', name: 'Armbar', category: 'Soumission', position_start: 'Garde fermée', gi: 'gi', tags: ['base'] }),
  tech({ id: '2', name: 'Kimura', category: 'Soumission', position_start: 'Demi-garde', gi: 'both', uncertain: true }),
  tech({ id: '3', name: 'Toreando', category: 'Passage de garde', gi: 'nogi', original_note: 'pas sûr de l’angle' }),
]

describe('filterTechniques', () => {
  it('sans filtre renvoie tout, trié par nom', () => {
    expect(filterTechniques(list, {}).map((t) => t.id)).toEqual(['1', '2', '3'])
  })
  it('recherche texte dans nom, note et tags, sans accents', () => {
    expect(filterTechniques(list, { q: 'ANGLE' }).map((t) => t.id)).toEqual(['3'])
    expect(filterTechniques(list, { q: 'base' }).map((t) => t.id)).toEqual(['1'])
  })
  it('filtre par catégorie, gi et incertitude', () => {
    expect(filterTechniques(list, { category: 'Soumission' })).toHaveLength(2)
    expect(filterTechniques(list, { gi: 'gi' }).map((t) => t.id)).toEqual(['1', '2'])
    expect(filterTechniques(list, { uncertainOnly: true }).map((t) => t.id)).toEqual(['2'])
  })
})

describe('techniqueFacets', () => {
  it('compte les catégories et positions, en ignorant les valeurs nulles', () => {
    const f = techniqueFacets(list)
    expect(f.categories).toEqual([{ value: 'Soumission', count: 2 }, { value: 'Passage de garde', count: 1 }])
    expect(f.positions.map((p) => p.value)).toEqual(['Demi-garde', 'Garde fermée'])
  })
})

describe('masteryLabel', () => {
  it('borne les valeurs', () => {
    expect(masteryLabel(0)).toBe('Découverte')
    expect(masteryLabel(5)).toBe('Maîtrisée')
    expect(masteryLabel(9)).toBe('Maîtrisée')
    expect(masteryLabel(-1)).toBe('Découverte')
  })
})
