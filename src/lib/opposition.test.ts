import { expect, it } from 'vitest'
import type { ReportEvent } from './sessionReport'
import { oppositionStats } from './opposition'

it('separe inconnus et zéros, et ignore les drills et les actions subies', () => {
  const fact: ReportEvent = { id: 'one', technique_id: 't', context: 'opposition',
    outcome: 'failure', relative_grade: 'higher', attempts: 2, successes: 0 }
  const groups = oppositionStats([
    fact,
    { ...fact, id: 'two', attempts: null, successes: null },
    { ...fact, id: 'three', context: 'drill', attempts: 3, successes: 1 },
    { ...fact, id: 'four', outcome: 'received' },
    { ...fact, id: 'five', technique_id: 'other' },
  ], 't')
  expect(groups.overall).toEqual({ attempts: 2, successes: 0, counted: 1, incomplete: 1 })
  expect(groups.higher).toEqual(groups.overall)
  expect(groups.equal.counted).toBe(0)
})
