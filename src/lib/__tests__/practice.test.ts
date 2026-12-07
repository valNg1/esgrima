import { describe, it, expect } from 'vitest'
import { personalWeeks, intensitySummary } from '../practice'
import { session } from '../../test/fixtures'

const TODAY = '2026-12-06' // dimanche, semaine du 30 nov.

describe('Heures personnelles (séances du pratiquant)', () => {
  it('somme les durées de MES séances par semaine, ignore celles des autres', () => {
    const weeks = personalWeeks({ sessions: [
      session({ id: 'a', session_date: '2026-12-01', duration_min: 90 }),
      session({ id: 'b', session_date: '2026-12-03', duration_min: 60 }),
      session({ id: 'x', session_date: '2026-12-03', duration_min: 600, owner_id: 'autre' }),
    ], me: 'u1', today: TODAY })
    expect(weeks[0].weekStart).toBe('2026-11-30')
    expect(weeks[0].hours).toBe(2.5)
  })
  it('semaine sans séance ou sans durée = non renseignée (null), jamais zéro', () => {
    const weeks = personalWeeks({ sessions: [session({ id: 'a', session_date: '2026-11-25', duration_min: null })], me: 'u1', today: TODAY })
    expect(weeks[0].hours).toBeNull()
    expect(weeks[1].hours).toBeNull()
  })
  it('ignore les séances futures', () => {
    const weeks = personalWeeks({ sessions: [session({ id: 'a', session_date: '2026-12-20', duration_min: 90 })], me: 'u1', today: TODAY })
    expect(weeks.every((w) => w.hours === null)).toBe(true)
  })
  it('couvre la saison (depuis le 1er septembre), semaine courante en premier', () => {
    const weeks = personalWeeks({ sessions: [], me: 'u1', today: TODAY })
    expect(weeks[0].weekStart).toBe('2026-11-30')
    expect(weeks.at(-1)!.weekStart).toBe('2026-08-31')
  })
})

describe('Synthèse intensité', () => {
  it('sans données : statut non renseigné, aucun niveau attribué', () => {
    const s = intensitySummary({ sessions: [], me: 'u1', today: TODAY })
    expect(s.status).toBe('non_renseigne')
    expect(s.persona).toBeNull()
    expect(s.week.hours).toBeNull()
    expect(s.week.level).toBeNull()
    expect(s.average.hours).toBeNull()
    expect(s.season.hours).toBe(0)
  })
  it('moyenne 4 semaines calculée sur les seules semaines renseignées', () => {
    const s = intensitySummary({ sessions: [
      session({ id: 'a', session_date: '2026-12-02', duration_min: 300 }), // 5 h
      session({ id: 'b', session_date: '2026-11-18', duration_min: 180 }), // 3 h, 2 semaines avant
    ], me: 'u1', today: TODAY })
    expect(s.average.weeks).toBe(2)
    expect(s.average.hours).toBe(4)
    expect(s.persona?.name).toBe('Assidu')
    expect(s.week.level?.name).toBe('Assidu')
    expect(s.status).toBe('ok')
  })
  it('une seule semaine renseignée : moyenne insuffisante, niveau de la semaine seul', () => {
    const s = intensitySummary({ sessions: [session({ id: 'a', session_date: '2026-12-02', duration_min: 540 })], me: 'u1', today: TODAY })
    expect(s.average.hours).toBeNull()
    expect(s.status).toBe('insuffisant')
    expect(s.week.level?.name).toBe('Très intensif')
    expect(s.persona).toBeNull()
  })
  it('semaines anciennes hors fenêtre de 4 semaines exclues de la moyenne', () => {
    const s = intensitySummary({ sessions: [
      session({ id: 'a', session_date: '2026-10-01', duration_min: 600 }),
      session({ id: 'b', session_date: '2026-10-08', duration_min: 600 }),
    ], me: 'u1', today: TODAY })
    expect(s.average.hours).toBeNull()
    expect(s.season.hours).toBe(20)
    expect(s.season.weeks).toBe(2)
  })
  it('cumul saison : uniquement depuis le début de saison', () => {
    const s = intensitySummary({ sessions: [
      session({ id: 'a', session_date: '2026-06-01', duration_min: 600 }),
      session({ id: 'b', session_date: '2026-09-10', duration_min: 90 }),
    ], me: 'u1', today: TODAY })
    expect(s.season.hours).toBe(1.5)
  })
  it('meilleur niveau hebdomadaire atteint sur la saison', () => {
    const s = intensitySummary({ sessions: [
      session({ id: 'a', session_date: '2026-10-01', duration_min: 420 }),
      session({ id: 'b', session_date: '2026-10-15', duration_min: 60 }),
    ], me: 'u1', today: TODAY })
    expect(s.best?.name).toBe('Intensif')
  })
})
