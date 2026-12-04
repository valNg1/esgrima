import { describe, it, expect } from 'vitest'
import { journalStats, weekKey } from '../journal'
import { session } from '../../test/fixtures'

describe('weekKey', () => {
  it('rattache un dimanche à la semaine ISO du lundi précédent', () => {
    expect(weekKey('2026-12-06')).toBe('2026-11-30')
    expect(weekKey('2026-11-30')).toBe('2026-11-30')
  })
})

describe('journalStats', () => {
  const today = '2026-12-04'
  it('gère une liste vide', () => {
    const s = journalStats([], today)
    expect(s).toMatchObject({ total: 0, minutes: 0, last30: 0, streakWeeks: 0, lastSessionDate: null, avgIntensity: null })
    expect(s.weekly).toHaveLength(8)
  })
  it('agrège minutes, 30 derniers jours, intensité et techniques les plus travaillées', () => {
    const s = journalStats([
      session({ id: 'a', session_date: '2026-12-03', duration_min: 90, intensity: 4, technique_ids: ['t1', 't2'] }),
      session({ id: 'b', session_date: '2026-11-26', duration_min: 60, intensity: 2, technique_ids: ['t1'] }),
      session({ id: 'c', session_date: '2026-09-01', duration_min: null, intensity: null }),
    ], today)
    expect(s.total).toBe(3)
    expect(s.minutes).toBe(150)
    expect(s.last30).toBe(2)
    expect(s.avgIntensity).toBe(3)
    expect(s.lastSessionDate).toBe('2026-12-03')
    expect(s.topTechniques[0]).toEqual({ id: 't1', count: 2 })
    expect(s.streakWeeks).toBe(2)
  })
  it('ignore les séances futures dans la série', () => {
    const s = journalStats([session({ id: 'f', session_date: '2026-12-20' })], today)
    expect(s.streakWeeks).toBe(0)
  })
})
