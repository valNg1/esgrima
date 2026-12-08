import { describe, expect, it } from 'vitest'
import { reportTotals, type ReportEvent } from './sessionReport'

describe('bilan du compte rendu', () => {
  it('ne transforme pas un compteur inconnu en réussite et sépare drill et actions subies', () => {
    const base: ReportEvent = {
      id: '1', technique_id: 'technique', context: 'opposition', outcome: 'success',
      relative_grade: null, attempts: null, successes: null,
    }
    expect(reportTotals([
      base,
      { ...base, id: '2', attempts: 4, successes: 2 },
      { ...base, id: '3', context: 'drill', attempts: 3, successes: 3 },
      { ...base, id: '4', outcome: 'received' },
    ])).toEqual({ events: 4, oppositionSuccesses: 2, hasOppositionSuccessCount: true })
    expect(reportTotals([base]).hasOppositionSuccessCount).toBe(false)
  })
})
