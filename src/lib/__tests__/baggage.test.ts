import { describe, it, expect } from 'vitest'
import { technicalBaggage } from '../baggage'
import { tech, experience } from '../../test/fixtures'

const STAFF = 'prof'
const library = [
  tech({ id: 'k', name: 'Kimura', owner_id: STAFF, created_at: '2026-10-05T10:00:00Z' }),
  tech({ id: 't', name: 'Triangle', owner_id: STAFF, created_at: '2026-09-20T10:00:00Z' }),
  tech({ id: 'a', name: 'Armlock', owner_id: STAFF, created_at: '2026-11-02T10:00:00Z' }),
  tech({ id: 'o', name: 'Omoplata', owner_id: STAFF, created_at: '2026-11-10T10:00:00Z' }),
]

describe('Bagage technique', () => {
  it('une capsule simplement disponible ne compte pas', () => {
    const b = technicalBaggage({ techniques: library, experiences: [], me: 'u1' })
    expect(b.count).toBe(0)
    expect(b.taught).toHaveLength(4)
    expect(b.level.name).toBe('Premiers pas')
  })
  it('compte les capsules distinctes évaluées par MOI, sans doublon', () => {
    const b = technicalBaggage({ techniques: library, me: 'u1', experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5 }),
      experience({ id: '2', technique_id: 'k', rating: 2, experienced_on: '2026-12-05' }),
      experience({ id: '3', technique_id: 't', rating: 4 }),
      experience({ id: '4', technique_id: 'a', rating: 5, owner_id: 'autre' }),
    ] })
    expect(b.count).toBe(2)
    expect(b.explored.map((e) => e.technique.id).sort()).toEqual(['k', 't'])
  })
  it('ignore les évaluations de capsules hors bibliothèque visible', () => {
    const b = technicalBaggage({ techniques: library, me: 'u1', experiences: [experience({ id: '1', technique_id: 'disparue', rating: 4 })] })
    expect(b.count).toBe(0)
  })
  it('à consolider / évaluées positivement selon la DERNIÈRE évaluation', () => {
    const b = technicalBaggage({ techniques: library, me: 'u1', experiences: [
      experience({ id: '1', technique_id: 'k', rating: 5, experienced_on: '2026-11-01' }),
      experience({ id: '2', technique_id: 'k', rating: 2, experienced_on: '2026-12-05' }),
      experience({ id: '3', technique_id: 't', rating: 4 }),
      experience({ id: '4', technique_id: 'o', rating: null, feeling: 'partiel' }),
    ] })
    expect(b.toConsolidate.map((e) => e.technique.id).sort()).toEqual(['k', 'o'])
    expect(b.positive.map((e) => e.technique.id)).toEqual(['t'])
  })
  it('galerie chronologique par semaine d’apprentissage', () => {
    const b = technicalBaggage({ techniques: library, me: 'u1', experiences: [
      experience({ id: '1', technique_id: 'a', rating: 4 }),
      experience({ id: '2', technique_id: 't', rating: 4 }),
      experience({ id: '3', technique_id: 'k', rating: 4 }),
    ] })
    expect(b.explored.map((e) => e.technique.id)).toEqual(['t', 'k', 'a'])
    expect(b.explored[0].weekLabel).toMatch(/^S38$/)
  })
  it('niveau et progression', () => {
    const many = Array.from({ length: 12 }, (_, i) => tech({ id: `c${i}`, name: `C${i}`, owner_id: STAFF }))
    const b = technicalBaggage({ techniques: many, me: 'u1', experiences: many.map((t, i) => experience({ id: String(i), technique_id: t.id, rating: 3 })) })
    expect(b.level.name).toBe('Boîte à outils')
    expect(b.progress.next?.name).toBe('Répertoire')
    expect(b.progress.remaining).toBe(13)
  })
})
