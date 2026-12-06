import { describe, it, expect } from 'vitest'
import { computeFighterXp, fighterStatus, libraryGaps, statusOf } from '../fighterXp'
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

describe('Statuts — référentiel martial GARRA (heures + techniques + XP)', () => {
  it('six statuts, repères JJB et seuils du PO', () => {
    expect(FIGHTER_STATUSES.map((s) => [s.name, s.belt, s.minHours, s.minTechniques, s.minXp])).toEqual([
      ['Rookie', 'Blanche débutant', 0, 0, 0],
      ['Practitioner', 'Blanche confirmé', 100, 10, 1200],
      ['Fighter', 'Bleue', 450, 30, 5100],
      ['Warrior', 'Violette', 1000, 60, 11200],
      ['Elite Fighter', 'Marron', 1700, 100, 19000],
      ['Mastermind', 'Noire', 2500, 150, 28000],
    ])
  })
  it('les trois conditions sont exigées conjointement', () => {
    expect(fighterStatus({ hours: 100, techniques: 10, xp: 1200 }).current.name).toBe('Practitioner')
    expect(fighterStatus({ hours: 300, techniques: 9, xp: 3180 }).current.name).toBe('Rookie')
    expect(fighterStatus({ hours: 99.9, techniques: 40, xp: 1900 }).current.name).toBe('Rookie')
    expect(fighterStatus({ hours: 100, techniques: 10, xp: 1199 }).current.name).toBe('Rookie')
    expect(fighterStatus({ hours: 2600, techniques: 39, xp: 26780 }).current.name).toBe('Fighter')
  })
  it('conditions restantes détaillées, progression < 100 % tant qu’une condition manque', () => {
    const s = fighterStatus({ hours: 150, techniques: 9, xp: 1680 })
    expect(s.current.name).toBe('Rookie')
    expect(s.next?.name).toBe('Practitioner')
    const byKey = Object.fromEntries(s.conditions.map((c) => [c.key, c]))
    expect(byKey.hours).toMatchObject({ met: true, remaining: 0 })
    expect(byKey.techniques).toMatchObject({ met: false, remaining: 1, target: 10 })
    expect(byKey.xp).toMatchObject({ met: true })
    expect(s.missing.map((c) => c.key)).toEqual(['techniques'])
    expect(s.progress).toBeLessThan(1)
    expect(s.progress).toBeCloseTo(0.9)
  })
  it('progression relative au statut courant', () => {
    const s = fighterStatus({ hours: 275, techniques: 20, xp: 3150 })
    expect(s.current.name).toBe('Practitioner')
    expect(s.progress).toBeCloseTo(Math.min((275 - 100) / 350, (20 - 10) / 20, (3150 - 1200) / 3900))
  })
  it('Mastermind : plus de prochain statut', () => {
    const s = fighterStatus({ hours: 2600, techniques: 160, xp: 30000 })
    expect(s.current.name).toBe('Mastermind')
    expect(s.next).toBeNull()
    expect(s.progress).toBe(1)
    expect(s.missing).toEqual([])
  })
  it('statusOf : heures personnelles, techniques distinctes pratiquées et XP réels', () => {
    const sessions = Array.from({ length: 70 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-11-01', duration_min: 90 }))
    const experiences = lib.map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, experienced_on: '2026-11-02' }))
    const xp = computeFighterXp({ sessions, experiences, techniques: lib, me: ME, today })
    const s = statusOf(xp)
    expect(s.conditions.find((c) => c.key === 'hours')!.value).toBe(105)
    expect(s.conditions.find((c) => c.key === 'techniques')!.value).toBe(3)
    expect(s.current.name).toBe('Rookie')
  })
  it('capacité de la bibliothèque : statuts inatteignables documentés, exigences inchangées', () => {
    expect(libraryGaps(39).map((g) => [g.status, g.missing])).toEqual([['Warrior', 21], ['Elite Fighter', 61], ['Mastermind', 111]])
    expect(libraryGaps(200)).toEqual([])
  })
})
