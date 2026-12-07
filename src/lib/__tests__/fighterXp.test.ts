import { describe, it, expect } from 'vitest'
import { computeFighterXp, fighterStatus, libraryGaps, statusOf } from '../fighterXp'
import { FIGHTER_STATUSES, XP_RULES } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-06'
const lib = [tech({ id: 'k', name: 'Kimura' }), tech({ id: 't', name: 'Triangle' }), tech({ id: 'a', name: 'Armlock' })]

describe('Fighter XP — règles', () => {
  it('règles officielles (ARB-01) : 10 / heure, 100 par technique acquise, 10 / consolidation réussie', () => {
    expect(XP_RULES).toEqual({ perHour: 10, perAcquired: 100, perConsolidation: 10, minEfficacy: 4 })
  })

  it('heures PERSONNELLES uniquement : séances renseignées, passées, du membre', () => {
    const sessions = [
      session({ id: 's1', owner_id: ME, session_date: '2026-12-01', duration_min: 60 }),
      session({ id: 's2', owner_id: ME, session_date: '2026-12-03', duration_min: 90 }),
      session({ id: 's3', owner_id: ME, session_date: '2026-12-04', duration_min: null }),
      session({ id: 's4', owner_id: ME, session_date: '2026-12-20', duration_min: 120 }),
      session({ id: 's5', owner_id: 'autre', session_date: '2026-12-01', duration_min: 600 }),
    ]
    const xp = computeFighterXp({ sessions, experiences: [], techniques: lib, me: ME, today })
    expect(xp.training.minutes).toBe(150)
    expect(xp.training.xp).toBe(25)
    expect(xp.training.missingDuration).toBe(1)
  })

  it('reprise historique (avant bascule) : +20 par première pratique, +10 par nouvelle date', () => {
    const experiences = [
      experience({ id: '1', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-01' }),
      experience({ id: '2', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-01' }),
      experience({ id: '3', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-08' }),
      experience({ id: '4', owner_id: ME, technique_id: 'k', experienced_on: '2026-11-15' }),
      experience({ id: '5', owner_id: ME, technique_id: 't', experienced_on: '2026-11-15' }),
      experience({ id: '6', owner_id: ME, technique_id: 't', experienced_on: '2027-01-10' }),
      experience({ id: '7', owner_id: 'autre', technique_id: 'a', experienced_on: '2026-11-15' }),
      experience({ id: '8', owner_id: ME, technique_id: 'hors-bibliotheque', experienced_on: '2026-11-15' }),
    ]
    const xp = computeFighterXp({ sessions: [], experiences, techniques: lib, me: ME, today })
    expect(xp.capsules.count).toBe(2)
    expect(xp.capsules.xp).toBe(40)
    expect(xp.historical.consolidations).toBe(2)
    expect(xp.historical.xp).toBe(60)
    expect(xp.consolidations.xp).toBe(0)
    expect(xp.technical).toBe(60)
    expect(xp.total).toBe(60)
  })

  it('une simple consultation (aucune expérience) ne rapporte rien ; membre sans historique = 0 XP', () => {
    const xp = computeFighterXp({ sessions: [], experiences: [], techniques: lib, me: ME, today })
    expect(xp.total).toBe(0)
  })

  it('déterministe et recalculé : supprimer ou modifier une séance ajuste le total', () => {
    const base = [session({ id: 's1', owner_id: ME, session_date: '2026-12-01', duration_min: 120 }), session({ id: 's2', owner_id: ME, session_date: '2026-12-02', duration_min: 60 })]
    const a = computeFighterXp({ sessions: base, experiences: [], techniques: lib, me: ME, today })
    const b = computeFighterXp({ sessions: base, experiences: [], techniques: lib, me: ME, today })
    expect(a).toEqual(b)
    expect(a.training.xp).toBe(30)
    expect(computeFighterXp({ sessions: base.slice(1), experiences: [], techniques: lib, me: ME, today }).training.xp).toBe(10)
    expect(computeFighterXp({ sessions: [{ ...base[0], duration_min: 30 }], experiences: [], techniques: lib, me: ME, today }).training.xp).toBe(5)
  })
})

describe('Statuts — revue PO 07/12/2026 : capital de points uniquement', () => {
  it('six statuts renommés, repères JJB indicatifs, seuils de points validés, aucun quota bloquant', () => {
    expect(FIGHTER_STATUSES.map((s) => [s.name, s.belt, s.minHours, s.minTechniques, s.minXp])).toEqual([
      ['Contender', 'Blanche', 0, 0, 0],
      ['Prospect', 'Blanche confirmée', 0, 0, 2000],
      ['Prelim', 'Bleue', 0, 0, 7500],
      ['Main Card', 'Violette', 0, 0, 16000],
      ['Top Contender', 'Marron', 0, 0, 27000],
      ['Champion', 'Noire', 0, 0, 40000],
    ])
  })
  it('les anciens quotas d’heures et de techniques ne bloquent plus', () => {
    expect(fighterStatus({ hours: 0, techniques: 0, xp: 2000 }).current.name).toBe('Prospect')
    expect(fighterStatus({ hours: 300, techniques: 9, xp: 3180 }).current.name).toBe('Prospect')
    expect(fighterStatus({ hours: 199.9, techniques: 40, xp: 2500 }).current.name).toBe('Prospect')
    expect(fighterStatus({ hours: 100, techniques: 10, xp: 1999 }).current.name).toBe('Contender')
    expect(fighterStatus({ hours: 2600, techniques: 39, xp: 27780 }).current.name).toBe('Top Contender')
  })
  it('une seule condition restante : les points', () => {
    const s = fighterStatus({ hours: 150, techniques: 9, xp: 2680 })
    expect(s.current.name).toBe('Prospect')
    expect(s.next?.name).toBe('Prelim')
    expect(s.conditions.map((c) => [c.key, c.target, c.remaining])).toEqual([['xp', 7500, 4820]])
  })
  it('progression relative au statut courant', () => {
    expect(fighterStatus({ hours: 275, techniques: 20, xp: 3150 }).progress).toBeCloseTo((3150 - 2000) / 5500)
  })
  it('Champion : plus de prochain statut', () => {
    const s = fighterStatus({ hours: 0, techniques: 0, xp: 40000 })
    expect(s.current.name).toBe('Champion')
    expect(s.next).toBeNull()
    expect(s.progress).toBe(1)
  })
  it('statusOf : points réels issus des heures personnelles et des techniques', () => {
    const sessions = Array.from({ length: 70 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-11-01', duration_min: 90 }))
    const experiences = lib.map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, experienced_on: '2026-11-02' }))
    const xp = computeFighterXp({ sessions, experiences, techniques: lib, me: ME, today })
    expect(xp.total).toBe(1050 + 60)
    expect(statusOf(xp).current.name).toBe('Contender')
  })
  it('bibliothèque limitée : plus aucun statut inatteignable faute de techniques', () => {
    expect(libraryGaps(39)).toEqual([])
  })
})
