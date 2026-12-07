import { describe, it, expect } from 'vitest'
import { computeConquistas, nextConquista } from '../conquistas'
import { CONQUISTAS } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-06'
const lib = Array.from({ length: 30 }, (_, i) => tech({ id: `t${i}`, name: `Tech ${i}` }))
const run = (p: Partial<Parameters<typeof computeConquistas>[0]> = {}) =>
  computeConquistas({ sessions: [], experiences: [], techniques: lib, me: ME, today, restWeeks: [], ...p })
const byId = (list: ReturnType<typeof computeConquistas>) => Object.fromEntries(list.map((c) => [c.id, c]))
const weekly = (dates: string[], minutes = 90) => dates.map((d, i) => session({ id: `w${i}`, owner_id: ME, session_date: d, duration_min: minutes }))

describe('Conquistas — référentiel', () => {
  it('six distinctions, noms français (Sprint 1 UX 2.0) + explication, identifiants inchangés', () => {
    expect(CONQUISTAS.map((c) => [c.id, c.name, c.target])).toEqual([
      ['casca-grossa', 'Ténacité', 4], ['cem-horas', 'Cent heures', 100], ['arsenal', 'Arsenal', 25],
      ['especialista', 'Spécialiste', 10], ['a-volta', 'Le retour', 1], ['centuriao', 'Centurion', 100],
    ])
    for (const c of CONQUISTAS) { expect(c.meaning.length).toBeGreaterThan(3); expect(c.condition.length).toBeGreaterThan(10) }
  })
  it('membre sans données : tout est verrouillé', () => {
    expect(run().every((c) => c.state === 'locked')).toBe(true)
  })
})

describe('Conquistas — calcul sur données réelles', () => {
  it('Casca Grossa : 4 semaines consécutives avec au moins une séance', () => {
    const c = byId(run({ sessions: weekly(['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-25']) }))['casca-grossa']
    expect(c.state).toBe('unlocked')
    expect(c.unlockedOn).toBe('2026-11-25')
    const broken = byId(run({ sessions: weekly(['2026-11-03', '2026-11-10', '2026-11-24', '2026-12-01']) }))['casca-grossa']
    expect(broken.state).toBe('progress')
    expect(broken.value).toBe(2)
  })
  it('Casca Grossa : une semaine de repos déclarée ne casse pas la série', () => {
    const c = byId(run({ sessions: weekly(['2026-11-03', '2026-11-10', '2026-11-24', '2026-12-01']), restWeeks: ['2026-11-16'] }))['casca-grossa']
    expect(c.state).toBe('unlocked')
  })
  it('Casca Grossa : la semaine en cours sans séance ne casse pas la série en cours', () => {
    const c = byId(run({ sessions: weekly(['2026-11-10', '2026-11-17', '2026-11-24']) }))['casca-grossa']
    expect(c.value).toBe(3)
  })
  it('Cem Horas : 100 heures personnelles cumulées, date de franchissement', () => {
    const s = Array.from({ length: 67 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: `2026-${String(1 + Math.floor(i / 20)).padStart(2, '0')}-${String(1 + (i % 20)).padStart(2, '0')}`, duration_min: 90 }))
    const c = byId(run({ sessions: s }))['cem-horas']
    expect(c.value).toBe(100.5)
    expect(c.state).toBe('unlocked')
    expect(c.unlockedOn).toBe('2026-04-07')
    const partial = byId(run({ sessions: s.slice(0, 10) }))['cem-horas']
    expect(partial).toMatchObject({ state: 'progress', value: 15, remaining: 85 })
  })
  it('Arsenal : 25 techniques distinctes pratiquées', () => {
    const exps = lib.slice(0, 25).map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, experienced_on: `2026-11-${String(1 + i).padStart(2, '0')}` }))
    const c = byId(run({ experiences: exps }))['arsenal']
    expect(c.state).toBe('unlocked')
    expect(c.unlockedOn).toBe('2026-11-25')
    expect(byId(run({ experiences: exps.slice(0, 7) }))['arsenal']).toMatchObject({ state: 'progress', value: 7, remaining: 18 })
  })
  it('Especialista : 10 dates de pratique d’une même technique', () => {
    const exps = Array.from({ length: 10 }, (_, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: 't0', experienced_on: `2026-11-${String(1 + i).padStart(2, '0')}` }))
    exps.push(experience({ id: 'dup', owner_id: ME, technique_id: 't0', experienced_on: '2026-11-10' }))
    const c = byId(run({ experiences: exps }))['especialista']
    expect(c.state).toBe('unlocked')
    expect(c.unlockedOn).toBe('2026-11-10')
    expect(c.focus).toBe('t0')
    expect(byId(run({ experiences: exps.slice(0, 4) }))['especialista']).toMatchObject({ value: 4, remaining: 6, focus: 't0' })
  })
  it('A Volta : reprise après au moins 30 jours sans séance', () => {
    expect(byId(run({ sessions: weekly(['2026-09-01', '2026-10-01']) }))['a-volta'].state).toBe('locked')
    const c = byId(run({ sessions: weekly(['2026-09-01', '2026-10-01', '2026-10-31']) }))['a-volta']
    expect(c.state).toBe('locked')
    const ok = byId(run({ sessions: weekly(['2026-09-01', '2026-10-02']) }))['a-volta']
    expect(ok).toMatchObject({ state: 'unlocked', unlockedOn: '2026-10-02' })
  })
  it('Centurião : 100 séances', () => {
    const s = Array.from({ length: 100 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-10-01', duration_min: null }))
    expect(byId(run({ sessions: s }))['centuriao'].state).toBe('unlocked')
    expect(byId(run({ sessions: s.slice(0, 40) }))['centuriao']).toMatchObject({ value: 40, remaining: 60 })
  })
  it('isolation : les données d’un autre membre ne comptent jamais ; dates futures ignorées', () => {
    const others = weekly(['2026-11-03', '2026-11-10', '2026-11-17', '2026-11-24']).map((s) => ({ ...s, owner_id: 'autre' }))
    const future = [session({ id: 'f', owner_id: ME, session_date: '2027-01-01', duration_min: 6000 })]
    expect(run({ sessions: [...others, ...future] }).every((c) => c.state === 'locked')).toBe(true)
  })
  it('prochaine distinction accessible : la plus avancée, hors A Volta et hors acquises', () => {
    const exps = lib.slice(0, 20).map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id }))
    const n = nextConquista(run({ experiences: exps, sessions: weekly(['2026-12-01']) }))
    expect(n?.id).toBe('arsenal')
    expect(nextConquista(run())?.id).not.toBe('a-volta')
  })
})
