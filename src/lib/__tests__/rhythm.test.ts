// Revue PO 07/12/2026 : « Mon rythme d'entraînement » — semaine en cours + moyenne des 4 semaines complètes précédentes.
import { describe, it, expect } from 'vitest'
import { trainingRhythm } from '../rhythm'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const V = 'https://youtu.be/x'
const techniques = [tech({ id: 'a', name: 'A', owner_id: 'prof', video_url: V }), tech({ id: 'b', name: 'B', owner_id: 'prof', video_url: V })]
const s = (id: string, d: string, min: number | null = 60, owner = ME) => session({ id, owner_id: owner, session_date: d, duration_min: min, created_at: `${d}T20:00:00Z` })
// Mercredi 16/12/2026 : semaine en cours du lundi 14 au dimanche 20 ; semaines complètes précédentes : 07, 30/11, 23/11, 16/11.
const today = '2026-12-16'

describe('Semaine en cours', () => {
  it('volume, séances, techniques acquises et consolidations réussies de la semaine (jusqu’à aujourd’hui)', () => {
    const r = trainingRhythm({ today, me: ME, techniques, sessions: [s('1', '2026-12-14', 90), s('2', '2026-12-16', 60), s('f', '2026-12-18', 60)],
      experiences: [
        experience({ id: 'x', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 4 }),
        experience({ id: 'y', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-15', efficacy: 5 }),
        experience({ id: 'z', owner_id: ME, technique_id: 'b', experienced_on: '2026-12-16', efficacy: 4 }),
      ] })
    expect(r.current).toMatchObject({ weekStart: '2026-12-14', minutes: 150, sessions: 2, acquired: 1, consolidations: 1, daysElapsed: 3 })
  })
})

describe('Référence : moyenne des semaines complètes précédentes', () => {
  it('quatre semaines complètes : moyennes hebdomadaires, semaine partielle exclue', () => {
    const r = trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [
      s('o', '2026-11-02', 600), s('1', '2026-11-16', 60), s('2', '2026-11-24', 120), s('3', '2026-11-26', 60), s('4', '2026-12-01', 60), s('5', '2026-12-08', 180), s('c', '2026-12-15', 30),
    ] })
    expect(r.reference).toEqual({ weeks: 4, from: '2026-11-16', to: '2026-12-13', minutes: 120, sessions: 1.25, acquired: 0, consolidations: 0 })
  })
  it('historique de deux semaines complètes : moyenne sur les semaines disponibles, période précisée', () => {
    const r = trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [s('1', '2026-12-02', 60), s('2', '2026-12-09', 120), s('3', '2026-12-10', 60)] })
    expect(r.reference).toMatchObject({ weeks: 2, from: '2026-11-30', to: '2026-12-13', minutes: 120, sessions: 1.5 })
  })
  it('une semaine complète sans séance compte dans la moyenne (pas de semaine ignorée)', () => {
    const r = trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [s('1', '2026-11-23', 240), s('2', '2026-12-15', 60)] })
    expect(r.reference).toMatchObject({ weeks: 3, minutes: 80, sessions: 1 / 3 })
  })
  it('premier entraînement cette semaine : pas encore de référence', () => {
    expect(trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [s('1', '2026-12-15')] }).reference).toBeNull()
  })
  it('aucune donnée : pas de référence, semaine à zéro', () => {
    const r = trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [] })
    expect(r.reference).toBeNull()
    expect(r.current).toMatchObject({ minutes: 0, sessions: 0 })
  })
  it('séances d’un autre pratiquant et durées absentes : ignorées (durée), comptées (séance)', () => {
    const r = trainingRhythm({ today, me: ME, techniques, experiences: [], sessions: [s('1', '2026-12-08', null), s('2', '2026-12-09', 60, 'autre'), s('3', '2026-12-15', 60)] })
    expect(r.reference).toMatchObject({ weeks: 1, minutes: 0, sessions: 1 })
  })
  it('acquisitions et consolidations datées dans les semaines de référence (règles ARB-01)', () => {
    const r = trainingRhythm({ today, me: ME, techniques, sessions: [s('1', '2026-12-08')], experiences: [
      experience({ id: '1', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-08', efficacy: 4 }),
      experience({ id: '2', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 4 }),
      experience({ id: '3', owner_id: ME, technique_id: 'b', experienced_on: '2026-12-11', efficacy: 2 }),
    ] })
    expect(r.reference).toMatchObject({ weeks: 1, acquired: 1, consolidations: 1 })
  })
})
