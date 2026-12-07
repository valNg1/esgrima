// ARB-01 validé (DT, 07/12/2026) : +10/h ; technique acquise +100 une seule fois ; consolidation réussie +10 ;
// création et vidéo : 0. Reprise historique : points acquis avant la bascule conservés, sans double comptage.
import { describe, it, expect } from 'vitest'
import { computeFighterXp } from '../fighterXp'
import { SWITCH_DATE, XP_RULES } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-20'
const V = 'https://youtu.be/x'
const lib = [
  tech({ id: 'a', name: 'A', owner_id: 'prof', video_url: V }),
  tech({ id: 'b', name: 'B', owner_id: 'prof', video_url: V }),
  tech({ id: 'c', name: 'C', owner_id: 'prof', video_url: null }),
  tech({ id: 'd', name: 'D', owner_id: 'prof', video_url: '  ' }),
]
const run = (o: { sessions?: ReturnType<typeof session>[]; experiences?: ReturnType<typeof experience>[]; techniques?: typeof lib } = {}) =>
  computeFighterXp({ sessions: o.sessions ?? [], experiences: o.experiences ?? [], techniques: o.techniques ?? lib, me: ME, today })

describe('Barème validé', () => {
  it('bascule le 07/12/2026, +10/h, +100 par technique acquise, +10 par consolidation réussie', () => {
    expect(SWITCH_DATE).toBe('2026-12-07')
    expect(XP_RULES).toMatchObject({ perHour: 10, perAcquired: 100, perConsolidation: 10 })
  })
  it('une heure : +10 ; heures collectives jamais comptées (pas de source)', () => {
    expect(run({ sessions: [session({ id: 's', owner_id: ME, session_date: '2026-12-10', duration_min: 90 })] }).total).toBe(15)
  })
  it('après bascule : créer une technique ou y ajouter une vidéo ne rapporte rien ; une simple pratique non plus', () => {
    const x = run({ sessions: [session({ id: 's', owner_id: ME, session_date: '2026-12-10', duration_min: 0, technique_ids: ['a', 'c'] })] })
    expect(x.technical).toBe(0)
    expect(x.capsules.count).toBe(2)
  })
})

describe('Acquisition (trois conditions)', () => {
  it('fiche + vidéo sur la fiche + efficacité ≥ 4 → +100, une seule fois', () => {
    const x = run({ experiences: [
      experience({ id: '1', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 4 }),
      experience({ id: '2', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 5 }),
    ] })
    expect(x.acquired).toMatchObject({ count: 1, ids: ['a'], xp: 100 })
    expect(x.total).toBe(100)
  })
  it('sans vidéo sur la fiche (vide ou blanche) : non acquise', () => {
    const x = run({ experiences: [experience({ id: '1', owner_id: ME, technique_id: 'c', experienced_on: '2026-12-10', efficacy: 5 }), experience({ id: '2', owner_id: ME, technique_id: 'd', experienced_on: '2026-12-10', efficacy: 5 })] })
    expect(x.acquired.count).toBe(0)
  })
  it('efficacité 3 : non acquise ; préférence ou difficulté 5 : sans effet ; ancienne note générique jamais assimilée', () => {
    const x = run({ experiences: [
      experience({ id: '1', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 3, preference: 5, difficulty: 5 }),
      experience({ id: '2', owner_id: ME, technique_id: 'b', experienced_on: '2026-12-10', rating: 5 }),
    ] })
    expect(x.acquired.count).toBe(0)
  })
  it('technique hors bibliothèque ou expérience d’un autre pratiquant : rien', () => {
    const x = run({ experiences: [experience({ id: '1', owner_id: ME, technique_id: 'zz', experienced_on: '2026-12-10', efficacy: 5 }), experience({ id: '2', owner_id: 'autre', technique_id: 'a', experienced_on: '2026-12-10', efficacy: 5 })] })
    expect(x.total).toBe(0)
  })
  it('expérience future : ignorée', () => {
    expect(run({ experiences: [experience({ id: '1', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-25', efficacy: 5 })] }).total).toBe(0)
  })
})

describe('Consolidations réussies', () => {
  it('+10 par autre date avec efficacité ≥ 4 après acquisition ; doublons du même jour et dates ratées ignorés', () => {
    const x = run({ experiences: [
      experience({ id: '1', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-08', efficacy: 4 }),
      experience({ id: '2', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-09', efficacy: 5 }),
      experience({ id: '3', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-09', efficacy: 5 }),
      experience({ id: '4', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-11', efficacy: 2 }),
      experience({ id: '5', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-12', efficacy: 4 }),
    ] })
    expect(x.consolidations).toMatchObject({ count: 2, xp: 20 })
    expect(x.total).toBe(120)
  })
  it('pas de consolidation sur une technique non acquise', () => {
    const x = run({ experiences: [experience({ id: '1', owner_id: ME, technique_id: 'c', experienced_on: '2026-12-08', efficacy: 5 }), experience({ id: '2', owner_id: ME, technique_id: 'c', experienced_on: '2026-12-09', efficacy: 5 })] })
    expect(x.consolidations.count).toBe(0)
  })
})

describe('Reprise historique (avant le 07/12/2026)', () => {
  const hist = {
    sessions: [
      session({ id: 'h1', owner_id: ME, session_date: '2026-11-01', duration_min: 60, technique_ids: ['a', 'b'] }),
      session({ id: 'h2', owner_id: ME, session_date: '2026-11-08', duration_min: 60, technique_ids: ['a'] }),
    ],
  }
  it('points historiques conservés : 20 par première pratique, 10 par consolidation, avant la bascule', () => {
    const x = run(hist)
    expect(x.historical).toEqual({ firstPractices: 2, consolidations: 1, xp: 50 })
    expect(x.total).toBe(20 + 50)
  })
  it('une technique historique devient acquise après la bascule : +80 seulement (100 au total), sans double comptage', () => {
    const x = run({ ...hist, experiences: [experience({ id: 'n', owner_id: ME, technique_id: 'a', experienced_on: '2026-12-10', efficacy: 5 })] })
    expect(x.acquired).toMatchObject({ count: 1, xp: 80 })
    expect(x.total).toBe(20 + 50 + 80)
  })
  it('modifier une ancienne expérience (datée avant la bascule) ne rend pas la technique acquise', () => {
    const x = run({ ...hist, experiences: [experience({ id: 'old', owner_id: ME, technique_id: 'b', experienced_on: '2026-11-20', efficacy: 5 })] })
    expect(x.acquired.count).toBe(0)
    expect(x.historical.consolidations).toBe(2)
  })
  it('aucune vidéo ni note attribuée aux techniques historiques : sans vidéo, la technique reste non acquise', () => {
    const x = run({ sessions: [session({ id: 'h', owner_id: ME, session_date: '2026-11-01', duration_min: 0, technique_ids: ['c'] })], experiences: [experience({ id: 'n', owner_id: ME, technique_id: 'c', experienced_on: '2026-12-10', efficacy: 5 })] })
    expect(x.acquired.count).toBe(0)
    expect(x.historical.xp).toBe(20)
  })
  it('pratiques après la bascule : plus de points de première pratique ni de consolidation à l’ancienne', () => {
    const x = run({ sessions: [session({ id: 'p', owner_id: ME, session_date: '2026-12-08', duration_min: 0, technique_ids: ['a', 'b'] }), session({ id: 'q', owner_id: ME, session_date: '2026-12-09', duration_min: 0, technique_ids: ['a'] })] })
    expect(x.historical.xp).toBe(0)
    expect(x.total).toBe(0)
  })
  it('cas PO réel reproduit : 61 h + 39 techniques historiques + 1 consolidation historique = 1 400 points', () => {
    const techs = Array.from({ length: 39 }, (_, i) => tech({ id: `t${i}`, name: `T${i}`, owner_id: 'prof' }))
    const sessions = [
      ...Array.from({ length: 38 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-10-01', duration_min: 0, technique_ids: [`t${i}`] })),
      session({ id: 'm', owner_id: ME, session_date: '2026-12-05', duration_min: 3660, technique_ids: ['t38', 't0'] }),
    ]
    const x = computeFighterXp({ sessions, experiences: [], techniques: techs, me: ME, today: '2026-12-07' })
    expect(x.historical).toEqual({ firstPractices: 39, consolidations: 1, xp: 790 })
    expect(x.total).toBe(610 + 790)
  })
})

describe('Intégrité de la reprise (ordre DT, 07/12 soir)', () => {
  it('bascule réelle : mise en production du 07/12/2026 à 18:07:35 UTC', async () => {
    const { SWITCH_AT } = await import('../fighterConfig')
    expect(SWITCH_AT).toBe('2026-12-07T18:07:35Z')
  })
  it('séance antidatée saisie APRÈS la bascule : aucun point historique', () => {
    const late = session({ id: 'late', owner_id: ME, session_date: '2026-11-15', duration_min: 60, technique_ids: ['a', 'b'], created_at: '2026-12-08T09:00:00Z' })
    const x = run({ sessions: [late] })
    expect(x.historical).toEqual({ firstPractices: 0, consolidations: 0, xp: 0 })
    expect(x.total).toBe(10)
  })
  it('expérience antidatée saisie après la bascule : aucun point historique', () => {
    const x = run({ experiences: [experience({ id: 'late', owner_id: ME, technique_id: 'a', experienced_on: '2026-11-20', created_at: '2026-12-09T10:00:00Z' })] })
    expect(x.historical.xp).toBe(0)
  })
  it('données saisies avant la bascule : acquis conservés', () => {
    const early = session({ id: 'e', owner_id: ME, session_date: '2026-12-07', duration_min: 0, technique_ids: ['a'], created_at: '2026-12-07T10:00:00Z' })
    expect(run({ sessions: [early] }).historical.xp).toBe(0)
    const before = session({ id: 'b', owner_id: ME, session_date: '2026-12-06', duration_min: 0, technique_ids: ['a'], created_at: '2026-12-07T10:00:00Z' })
    expect(run({ sessions: [before] }).historical.xp).toBe(20)
  })
})
