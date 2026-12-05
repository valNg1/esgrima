import { describe, it, expect } from 'vitest'
import { buildWeeklyActivity, isoWeek } from '../weeklyActivity'
import { tech } from '../../test/fixtures'

describe('isoWeek', () => {
  it('numéro de semaine ISO', () => {
    expect(isoWeek('2026-12-05')).toBe(49)
    expect(isoWeek('2027-01-01')).toBe(53)
    expect(isoWeek('2026-09-01')).toBe(36)
  })
})

describe('buildWeeklyActivity', () => {
  const techniques = [
    tech({ id: 'a', name: 'A', created_at: '2026-12-04T15:52:45Z' }),
    tech({ id: 'b', name: 'B', created_at: '2026-12-04T16:00:00Z' }),
    tech({ id: 'c', name: 'C', created_at: '2026-11-25T10:00:00Z' }),
  ]
  const volumes = [{ week_start: '2026-11-30', hours: 4.5 }, { week_start: '2026-11-23', hours: 3 }]
  const rows = buildWeeklyActivity({ today: '2026-12-05', volumes, techniques })

  it('une ligne par semaine de la saison, la plus récente en premier', () => {
    expect(rows[0]).toMatchObject({ weekStart: '2026-11-30', label: 'S49', period: '30 nov. – 6 déc.', hours: 4.5, capsules: 2 })
    expect(rows[1]).toMatchObject({ weekStart: '2026-11-23', hours: 3, capsules: 1 })
    expect(rows.at(-1)?.weekStart).toBe('2026-08-31')
    expect(rows).toHaveLength(14)
  })
  it('semaine sans volume renseigné : null (et non zéro inventé)', () => {
    expect(rows[2]).toMatchObject({ weekStart: '2026-11-16', hours: null, capsules: 0 })
  })
  it('échelle des barres sur le maximum de la saison', () => {
    expect(rows[0].ratio).toBe(1)
    expect(rows[1].ratio).toBeCloseTo(3 / 4.5)
    expect(rows[2].ratio).toBe(0)
  })
})

describe('buildWeeklyActivity — arbitrage PO capsules historiques', () => {
  it('capsules importées : date d’apprentissage si connue, sinon création ; nouvelles : création', () => {
    const rows = buildWeeklyActivity({ today: '2026-12-05', volumes: [], techniques: [
      tech({ id: 'h1', name: 'Hist datée', tags: ['esg-0002'], learned_on: '2026-11-06', created_at: '2026-12-04T15:00:00Z' }),
      tech({ id: 'h2', name: 'Hist sans date', tags: ['esg-0002'], learned_on: null, created_at: '2026-12-04T15:00:00Z' }),
      tech({ id: 'n1', name: 'Nouvelle', tags: [], learned_on: '2026-11-06', created_at: '2026-12-05T08:00:00Z' }),
    ] })
    const by = Object.fromEntries(rows.map((r) => [r.weekStart, r.capsules]))
    expect(by['2026-11-02']).toBe(1)
    expect(by['2026-11-30']).toBe(2)
  })
})
