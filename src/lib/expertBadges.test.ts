import { expect, it } from 'vitest'
import { expertProgress, nextExpertGoals } from './expertBadges'
import type { ReportEvent, SessionReport } from './sessionReport'

const event = (id: string, count: number): ReportEvent => ({
  id, technique_id: id, context: 'opposition', outcome: 'success', relative_grade: 'equal', attempts: count, successes: count,
})
const report = (events: ReportEvent[], revision = 1): SessionReport => ({
  session_id: 'session', original_body: '', body: '', events, revision,
})

it('attribue un badge à dix, ignore les faits non qualifiants et recalcule après correction', () => {
  const below = report([event('a', 9), { ...event('x', 30), context: 'drill' },
    { ...event('y', 30), relative_grade: 'lower' }, { ...event('z', 10), successes: null },
    { ...event('w', 10), outcome: 'received' }])
  expect(expertProgress([below, below]).badgeIds).toEqual([])
  const qualified = report([{ ...event('a', 10), relative_grade: 'higher' }], 2)
  expect(expertProgress([below, qualified]).badgeIds).toEqual(['a'])
  expect(expertProgress([qualified, report([event('a', 8)], 3)]).badgeIds).toEqual([])
})

it('donne une stripe seulement après cinq badges techniques distincts', () => {
  const four = ['a', 'b', 'c', 'd'].map((id) => event(id, 20))
  expect(expertProgress([report(four)]).stripes).toBe(0)
  expect(expertProgress([report([...four, event('e', 10)])]).stripes).toBe(1)
})

it('propose les trois techniques les plus proches sans inventer de réussite', () => {
  const techniques = ['a', 'b', 'c', 'd', 'e', 'f'].map((id) => ({ id, name: id }))
  const counts = new Map([['a', 2], ['b', 8], ['c', 9], ['d', 7], ['e', 10]])
  expect(nextExpertGoals(counts, techniques).map(({ id, remaining }) => [id, remaining]))
    .toEqual([['c', 1], ['b', 2], ['d', 3]])
})
