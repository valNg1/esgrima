import { describe, it, expect } from 'vitest'
import { filterTechniques, techniqueFacets, masteryLabel, relatedTechniques } from '../library'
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
  it('suit l’échelle du DT et distingue « non évalué »', () => {
    expect(masteryLabel(null)).toBe('Non évalué')
    expect(masteryLabel(1)).toBe('Découverte')
    expect(masteryLabel(2)).toBe("En cours d'acquisition")
    expect(masteryLabel(3)).toBe('Maîtrisée en drill')
    expect(masteryLabel(4)).toBe('Maîtrisée en opposition')
    expect(masteryLabel(5)).toBe('Prête à enseigner')
    expect(masteryLabel(9)).toBe('Prête à enseigner')
  })
})

describe('filtres position et maîtrise', () => {
  const l = [
    tech({ id: 'a', name: 'A', position_start: 'Demi-garde', mastery: null }),
    tech({ id: 'b', name: 'B', position_start: 'Garde fermée', mastery: 3 }),
  ]
  it('filtre par position', () => {
    expect(filterTechniques(l, { position: 'Demi-garde' }).map((t) => t.id)).toEqual(['a'])
  })
  it('filtre par niveau de maîtrise, 0 = non évalué', () => {
    expect(filterTechniques(l, { mastery: 3 }).map((t) => t.id)).toEqual(['b'])
    expect(filterTechniques(l, { mastery: 0 }).map((t) => t.id)).toEqual(['a'])
  })
  it('recherche aussi dans le code et les noms EN/PT', () => {
    const x = [tech({ id: 'c', name: 'Clé de bras', code: 'ESG-T-0007', name_en: 'Armbar', name_pt: 'Chave de braço' })]
    expect(filterTechniques(x, { q: 'armbar' })).toHaveLength(1)
    expect(filterTechniques(x, { q: 'esg-t-0007' })).toHaveLength(1)
    expect(filterTechniques(x, { q: 'chave' })).toHaveLength(1)
  })
})

describe('relatedTechniques', () => {
  it('agrège parent, variantes, liens déclarés (dans les deux sens) et enchaînements', () => {
    const list = [
      tech({ id: 'p', name: 'Passage demi-garde' }),
      tech({ id: 'v', name: 'Dégagement de la jambe', parent_id: 'p' }),
      tech({ id: 'r', name: 'Knee shield', related_ids: ['p'] }),
      tech({ id: 'z', name: 'Sans lien' }),
    ]
    const rel = relatedTechniques('p', list, [{ id: 'l', owner_id: 'u1', from_technique_id: 'p', to_technique_id: 'z', kind: 'enchainement', trigger_text: null, note: null, created_at: '' }])
    expect(rel.map((r) => [r.technique.id, r.relation])).toEqual([
      ['v', 'Variante'],
      ['r', 'Associée'],
      ['z', 'Enchaînement →'],
    ])
    expect(relatedTechniques('v', list, []).map((r) => r.relation)).toEqual(['Technique parente'])
  })
})

describe('tri', () => {
  it('ignore guillemets et accents dans le tri alphabétique', () => {
    const l = [tech({ id: '1', name: '« Lean arm » et prise du dos' }), tech({ id: '2', name: 'Americana' }), tech({ id: '3', name: 'Étranglement' })]
    expect(filterTechniques(l, {}).map((t) => t.id)).toEqual(['2', '3', '1'])
  })
})
