import { describe, it, expect } from 'vitest'
import { computeFighterXp, fighterStatus } from '../fighterXp'
import { FIGHTER_STATUSES, XP_RULES } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-06'
const lib = [tech({ id: 'k', name: 'Kimura' }), tech({ id: 't', name: 'Triangle' }), tech({ id: 'a', name: 'Armlock' })]

describe('Fighter XP — règles', () => {
  it('règles officielles : 10 XP / heure, 20 XP / capsule pratiquée, 10 XP / consolidation', () => {
    expect(XP_RULES).toEqual({ perHour: 10, perCapsule: 20, perConsolidation: 10 })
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

  it('capsule pratiquée = +20 une seule fois ; consolidation = +10 par nouvelle date de pratique', () => {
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
    expect(xp.consolidations.count).toBe(2)
    expect(xp.consolidations.xp).toBe(20)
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

describe('Statuts du Fighting Club', () => {
  it('six statuts dans l’ordre, seuils XP du PO', () => {
    expect(FIGHTER_STATUSES.map((s) => [s.name, s.minXp])).toEqual([
      ['Rookie', 0], ['Practitioner', 100], ['Fighter', 300], ['Warrior', 750], ['Elite Fighter', 1500], ['Mastermind', 3000],
    ])
  })
  it('statut, prochain statut, progression et XP restants', () => {
    const s = fighterStatus({ total: 160, training: 100, technical: 60 })
    expect(s.current.name).toBe('Practitioner')
    expect(s.next?.name).toBe('Fighter')
    expect(s.remaining).toBe(140)
    expect(s.progress).toBeCloseTo(0.3)
  })
  it('les statuts supérieurs exigent les deux dimensions : entraînement ET bagage technique', () => {
    const onlyMats = fighterStatus({ total: 900, training: 900, technical: 0 })
    expect(onlyMats.current.name).toBe('Practitioner')
    expect(onlyMats.blockedBy).toEqual(expect.objectContaining({ status: 'Fighter', dimension: 'technical' }))
    const onlyTech = fighterStatus({ total: 900, training: 0, technical: 900 })
    expect(onlyTech.current.name).toBe('Practitioner')
    expect(onlyTech.blockedBy?.dimension).toBe('training')
    expect(fighterStatus({ total: 900, training: 450, technical: 450 }).current.name).toBe('Warrior')
  })
  it('XP restants = le plus grand écart entre total et dimension manquante', () => {
    const s = fighterStatus({ total: 320, training: 300, technical: 20 })
    expect(s.current.name).toBe('Practitioner')
    expect(s.next?.name).toBe('Fighter')
    expect(s.remaining).toBe(s.next!.minTechnical - 20)
  })
  it('Mastermind : plus de prochain statut', () => {
    const s = fighterStatus({ total: 5000, training: 2500, technical: 2500 })
    expect(s.current.name).toBe('Mastermind')
    expect(s.next).toBeNull()
    expect(s.progress).toBe(1)
  })
})
