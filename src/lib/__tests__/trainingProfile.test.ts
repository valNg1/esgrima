// ESG-0072 — Profil d'entraînement : moyenne des 4 dernières semaines complètes (lundi → dimanche, semaine en cours exclue).
import { describe, expect, it } from 'vitest'
import { profileLabel, trainingProfile } from '../trainingProfile'
import type { TrainingSession } from '../../types'

const s = (session_date: string, duration_min: number | null, owner_id = 'me'): TrainingSession =>
  ({ id: `${session_date}-${duration_min}`, owner_id, session_date, duration_min, session_type: 'cours', gi: 'gi', intensity: null, rounds: null, notes: null, technique_ids: [], created_at: '' })
// Jeudi 10/12/2026 : semaine en cours = 07/12 ; semaines complètes = 30/11, 23/11, 16/11, 09/11.
const today = '2026-12-10'

describe('profileLabel', () => {
  it('seuils du PO aux bornes : < 2 occasionnel, 2 à < 4 régulier, 4 à < 6 engagé, 6 à < 10 intensif, ≥ 10 très intensif', () => {
    expect([1.99, 2, 3.99, 4, 5.99, 6, 9.99, 10, 14].map(profileLabel)).toEqual(
      ['occasionnel', 'régulier', 'régulier', 'engagé', 'engagé', 'intensif', 'intensif', 'très intensif', 'très intensif'])
  })
})

describe('trainingProfile', () => {
  it('moyenne des 4 semaines complètes, semaine en cours exclue, et historique de 8 semaines', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [
      s('2026-12-08', 600), s('2026-12-01', 240), s('2026-11-24', 180), s('2026-11-17', 300), s('2026-11-10', 240), s('2026-11-03', 60), s('2026-10-01', 60),
    ] })
    expect(p.average).toBeCloseTo((240 + 180 + 300 + 240) / 60 / 4)
    expect(p.label).toBe('engagé')
    expect(p.weeks).toHaveLength(8)
    expect(p.weeks[0]).toMatchObject({ weekStart: '2026-11-30', hours: 4, state: 'data' })
    expect(p.current).toMatchObject({ weekStart: '2026-12-07', hours: 10 })
  })
  it('distingue l\'absence d\'entraînement (0 h) des semaines sans données (avant la première séance)', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [s('2026-11-18', 120), s('2026-12-02', 120)] })
    expect(p.weeks.map((w) => w.state)).toEqual(['data', 'zero', 'data', 'missing', 'missing', 'missing', 'missing', 'missing'])
    expect(p.weeksCounted).toBe(3)
    expect(p.average).toBeCloseTo(4 / 3)
  })
  it('tendance : écart avec les 4 semaines précédentes, uniquement si elles ont des données', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [
      s('2026-12-01', 300), s('2026-11-24', 300), s('2026-11-17', 300), s('2026-11-10', 300),
      s('2026-11-03', 120), s('2026-10-27', 120), s('2026-10-20', 120), s('2026-10-13', 120),
    ] })
    expect(p.trend).toEqual({ previous: 2, delta: 3, direction: 'hausse' })
    expect(trainingProfile({ me: 'me', today, sessions: [s('2026-12-01', 300)] }).trend).toBeNull()
  })
  it('tendance non calculée si la période précédente est incomplète (semaines sans données ≠ zéro)', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [
      s('2026-12-01', 300), s('2026-11-24', 300), s('2026-11-17', 300), s('2026-11-10', 300), s('2026-11-03', 60)] })
    expect(p.weeks.slice(4).map((w) => w.state)).toEqual(['data', 'missing', 'missing', 'missing'])
    expect(p.trend).toBeNull()
  })
  it('aucune semaine complète avec données : pas de profil (et non « occasionnel »)', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [s('2026-12-08', 90)] })
    expect(p.average).toBeNull()
    expect(p.label).toBeNull()
    expect(p.current.hours).toBe(1.5)
  })
  it('ignore les séances d\'un autre compte et les durées absentes', () => {
    const p = trainingProfile({ me: 'me', today, sessions: [s('2026-12-01', 240), s('2026-12-01', 600, 'other'), s('2026-12-02', null)] })
    expect(p.weeks[0].hours).toBe(4)
  })
})
