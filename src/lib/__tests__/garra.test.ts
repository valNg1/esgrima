import { describe, it, expect, beforeEach } from 'vitest'
import { garraWeek, clampGoals } from '../garra'
import { loadGarraSettings, saveGarraSettings } from '../garraSettings'
import { GARRA_DEFAULT_GOALS } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-06' // dimanche ; semaine du lundi 30 nov.
const lib = [tech({ id: 'k', name: 'Kimura' }), tech({ id: 't', name: 'Triangle' }), tech({ id: 'a', name: 'Armlock' })]
const run = (p: Partial<Parameters<typeof garraWeek>[0]> = {}) =>
  garraWeek({ sessions: [], experiences: [], techniques: lib, me: ME, today, goals: GARRA_DEFAULT_GOALS, rest: false, ...p })

describe('Garra — challenge hebdomadaire', () => {
  it('objectif initial : 2 entraînements, 1 nouvelle technique, 1 consolidation', () => {
    expect(GARRA_DEFAULT_GOALS).toEqual({ sessions: 2, newTechniques: 1, consolidations: 1 })
    const g = run()
    expect(g.weekStart).toBe('2026-11-30')
    expect(g.items.map((i) => [i.key, i.done, i.goal])).toEqual([['sessions', 0, 2], ['newTechniques', 0, 1], ['consolidations', 0, 1]])
    expect(g.score).toBe(0)
  })
  it('chaque action éligible = 25 % avec les objectifs initiaux', () => {
    const g = run({ sessions: [session({ id: 's1', owner_id: ME, session_date: '2026-12-01' })] })
    expect(g.score).toBe(25)
    expect(g.stepPercent).toBe(25)
  })
  it('séances de la semaine seulement, du membre, passées ; plafonnées à l’objectif', () => {
    const g = run({ sessions: [
      session({ id: 'a', owner_id: ME, session_date: '2026-11-29' }),
      session({ id: 'b', owner_id: ME, session_date: '2026-12-01' }),
      session({ id: 'c', owner_id: ME, session_date: '2026-12-02' }),
      session({ id: 'd', owner_id: ME, session_date: '2026-12-03' }),
      session({ id: 'e', owner_id: 'autre', session_date: '2026-12-03' }),
      session({ id: 'f', owner_id: ME, session_date: '2026-12-08' }),
    ] })
    expect(g.items[0].done).toBe(3)
    expect(g.score).toBe(50)
  })
  it('nouvelle technique = 1re pratique cette semaine ; consolidation = nouvelle date sur une technique déjà pratiquée', () => {
    const g = run({ experiences: [
      experience({ id: '1', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-10' }),
      experience({ id: '2', owner_id: ME, technique_id: 'k', experienced_on: '2026-12-02' }),
      experience({ id: '3', owner_id: ME, technique_id: 'k', experienced_on: '2026-12-02' }),
      experience({ id: '4', owner_id: ME, technique_id: 't', experienced_on: '2026-12-01' }),
      experience({ id: '5', owner_id: ME, technique_id: 't', experienced_on: '2026-12-04' }),
      experience({ id: '6', owner_id: 'autre', technique_id: 'a', experienced_on: '2026-12-04' }),
    ] })
    expect(g.items[1].done).toBe(1)
    expect(g.items[2].done).toBe(2)
    expect(g.score).toBe(50)
  })
  it('100 % quand tout est réalisé', () => {
    const g = run({
      sessions: [session({ id: 'a', owner_id: ME, session_date: '2026-12-01' }), session({ id: 'b', owner_id: ME, session_date: '2026-12-03' })],
      experiences: [experience({ id: '1', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-10' }), experience({ id: '2', owner_id: ME, technique_id: 'k', experienced_on: '2026-12-02' }), experience({ id: '3', owner_id: ME, technique_id: 't', experienced_on: '2026-12-03' })],
    })
    expect(g.score).toBe(100)
    expect(g.complete).toBe(true)
  })
  it('objectifs configurables : le score suit les objectifs du membre', () => {
    const g = run({ goals: { sessions: 1, newTechniques: 0, consolidations: 0 }, sessions: [session({ id: 'a', owner_id: ME, session_date: '2026-12-01' })] })
    expect(g.items).toHaveLength(1)
    expect(g.score).toBe(100)
  })
  it('semaine de repos : aucun score, aucune pression', () => {
    const g = run({ rest: true })
    expect(g.rest).toBe(true)
    expect(g.score).toBeNull()
  })
  it('bornes des objectifs : au moins un objectif, plafonds raisonnables', () => {
    expect(clampGoals({ sessions: 0, newTechniques: 0, consolidations: 0 })).toEqual({ sessions: 1, newTechniques: 0, consolidations: 0 })
    expect(clampGoals({ sessions: 30, newTechniques: -2, consolidations: 9 })).toEqual({ sessions: 7, newTechniques: 0, consolidations: 5 })
  })
})

describe('Réglages Garra (par membre)', () => {
  beforeEach(() => localStorage.clear())
  it('valeurs initiales puis persistance par utilisateur', () => {
    expect(loadGarraSettings('u1')).toEqual({ goals: GARRA_DEFAULT_GOALS, restWeeks: [] })
    saveGarraSettings('u1', { goals: { sessions: 3, newTechniques: 1, consolidations: 2 }, restWeeks: ['2026-11-30'] })
    expect(loadGarraSettings('u1').goals.sessions).toBe(3)
    expect(loadGarraSettings('u2').goals).toEqual(GARRA_DEFAULT_GOALS)
  })
  it('données corrompues : retour aux valeurs initiales', () => {
    localStorage.setItem('esg.garra.u1', '{oops')
    expect(loadGarraSettings('u1')).toEqual({ goals: GARRA_DEFAULT_GOALS, restWeeks: [] })
  })
})
