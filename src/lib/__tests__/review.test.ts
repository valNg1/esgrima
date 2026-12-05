import { describe, it, expect } from 'vitest'
import { reviewPlan } from '../review'
import { tech, experience } from '../../test/fixtures'

const today = '2026-12-05'
const lib = [
  tech({ id: 'a', name: 'Kimura', owner_id: 'admin' }),
  tech({ id: 'b', name: 'Triangle', owner_id: 'admin' }),
  tech({ id: 'c', name: 'Armlock', owner_id: 'admin' }),
  tech({ id: 'd', name: 'Omoplata', owner_id: 'admin' }),
]

describe('Chief of Staff — révision personnelle (capsules partagées incluses)', () => {
  it('priorité aux difficultés de l’élève, puis aux techniques non travaillées depuis longtemps, puis jamais pratiquées', () => {
    const exps = [
      experience({ id: '1', technique_id: 'a', owner_id: 'me', rating: 2, experienced_on: '2026-12-01' }),
      experience({ id: '2', technique_id: 'b', owner_id: 'me', rating: 4, experienced_on: '2026-10-01' }),
      experience({ id: '3', technique_id: 'c', owner_id: 'me', rating: 5, experienced_on: '2026-12-04' }),
    ]
    const plan = reviewPlan({ techniques: lib, experiences: exps, me: 'me', today })
    expect(plan.map((p) => p.technique.id)).toEqual(['a', 'b', 'd'])
    expect(plan[0].reason).toMatch(/difficile/i)
    expect(plan[1].reason).toMatch(/65 jours/)
    expect(plan[2].reason).toMatch(/jamais pratiquée/i)
  })
  it('n’utilise que les expériences de l’élève, jamais celles des autres', () => {
    const exps = [experience({ id: 'x', technique_id: 'a', owner_id: 'other', rating: 1, experienced_on: '2026-12-04' })]
    const plan = reviewPlan({ techniques: lib.slice(0, 1), experiences: exps, me: 'me', today })
    expect(plan[0].reason).toMatch(/jamais pratiquée/i)
  })
  it('évaluation récente réussie : rien à réviser', () => {
    const exps = [experience({ id: '1', technique_id: 'a', owner_id: 'me', rating: 4, experienced_on: '2026-12-03' })]
    expect(reviewPlan({ techniques: lib.slice(0, 1), experiences: exps, me: 'me', today })).toEqual([])
  })
  it('au plus 5 recommandations', () => {
    const many = Array.from({ length: 9 }, (_, i) => tech({ id: `t${i}`, name: `T${i}`, owner_id: 'admin' }))
    expect(reviewPlan({ techniques: many, experiences: [], me: 'me', today })).toHaveLength(5)
  })
})
