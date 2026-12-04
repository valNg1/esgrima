import { describe, it, expect } from 'vitest'
import { currentSeason, seasonProgress, upcomingEvents, defaultSeasonDates } from '../season'
import { season, event } from '../../test/fixtures'

describe('season', () => {
  const seasons = [
    season({ id: 's1', start_date: '2025-09-01', end_date: '2026-07-31' }),
    season({ id: 's2', start_date: '2026-09-01', end_date: '2027-07-31' }),
  ]
  it('trouve la saison en cours', () => {
    expect(currentSeason(seasons, '2026-12-04')?.id).toBe('s2')
    expect(currentSeason(seasons, '2026-08-15')).toBeNull()
    expect(currentSeason([], '2026-12-04')).toBeNull()
  })
  it('calcule la progression bornée entre 0 et 100', () => {
    expect(seasonProgress(seasons[1], '2026-09-01')).toBe(0)
    expect(seasonProgress(seasons[1], '2027-07-31')).toBe(100)
    expect(seasonProgress(seasons[1], '2028-01-01')).toBe(100)
    const mid = seasonProgress(seasons[1], '2026-12-04')
    expect(mid).toBeGreaterThan(20)
    expect(mid).toBeLessThan(35)
  })
  it('liste les événements à venir non annulés, triés', () => {
    const list = upcomingEvents([
      event({ id: 'a', event_date: '2027-03-01', title: 'Open' }),
      event({ id: 'b', event_date: '2026-12-10', title: 'Passage bleue' }),
      event({ id: 'c', event_date: '2026-11-01', title: 'Passé' }),
      event({ id: 'd', event_date: '2026-12-20', title: 'Annulé', status: 'annule' }),
    ], '2026-12-04', 5)
    expect(list.map((e) => e.id)).toEqual(['b', 'a'])
  })
  it('propose des dates de saison sportive (septembre → juillet)', () => {
    expect(defaultSeasonDates('2026-12-04')).toEqual({ label: 'Saison 2026-2027', start_date: '2026-09-01', end_date: '2027-07-31' })
    expect(defaultSeasonDates('2027-03-10')).toEqual({ label: 'Saison 2026-2027', start_date: '2026-09-01', end_date: '2027-07-31' })
  })
})
