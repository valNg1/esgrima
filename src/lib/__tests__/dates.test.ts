import { describe, it, expect } from 'vitest'
import { daysBetween, addDays, formatDateFr, todayIso } from '../dates'

describe('dates', () => {
  it('daysBetween compte les jours calendaires', () => {
    expect(daysBetween('2026-12-01', '2026-12-04')).toBe(3)
    expect(daysBetween('2026-12-04', '2026-12-01')).toBe(-3)
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })
  it('addDays', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02')
  })
  it('formatDateFr', () => {
    expect(formatDateFr('2026-12-04')).toBe('4 déc. 2026')
    expect(formatDateFr(null)).toBe('—')
  })
  it('todayIso au format AAAA-MM-JJ', () => {
    expect(todayIso(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04')
  })
})
