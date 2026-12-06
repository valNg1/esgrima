import { describe, it, expect } from 'vitest'
import { buildFighterActions } from '../fighterActions'
import { computeFighterXp, statusOf } from '../fighterXp'
import { XP_RULES } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'

const ME = 'me'
const today = '2026-12-06'
const lib = Array.from({ length: 8 }, (_, i) => tech({ id: `t${i}`, name: `Tech ${i}`, created_at: `2026-11-0${i + 1}T10:00:00Z` }))

function run(sessions = [] as ReturnType<typeof session>[], experiences = [] as ReturnType<typeof experience>[]) {
  const xp = computeFighterXp({ sessions, experiences, techniques: lib, me: ME, today })
  const status = statusOf(xp)
  return buildFighterActions({ sessions, experiences, techniques: lib, me: ME, today, xp, status })
}
const hours = (n: number) => Array.from({ length: n }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: `2026-11-${String(10 + (i % 18)).padStart(2, '0')}`, duration_min: 120 }))

describe('À toi de jouer — moteur de progression', () => {
  it('nouveau membre : 3 actions engageantes, cliquables, avec leurs XP réels', () => {
    const a = run()
    expect(a).toHaveLength(3)
    expect(a.map((x) => x.kind)).toEqual(expect.arrayContaining(['capsule', 'train']))
    for (const x of a) expect(x.to).toMatch(/^\//)
    expect(a.find((x) => x.kind === 'capsule')!.xp).toBe(`+${XP_RULES.perCapsule} XP`)
    expect(a.find((x) => x.kind === 'train')!.xp).toBe(`+${XP_RULES.perHour} XP / heure`)
  })

  it('jamais plus de 3 actions', () => {
    const exps = lib.slice(0, 3).map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, rating: 2, experienced_on: '2026-11-20' }))
    expect(run([session({ id: 'x', owner_id: ME, session_date: '2026-12-02', duration_min: null }), ...hours(2)], exps).length).toBeLessThanOrEqual(3)
  })

  it('beaucoup d’entraînement, peu de techniques : priorité au bagage technique', () => {
    const a = run(hours(10))
    expect(a[0].kind).toBe('capsule')
    expect(a[0].to).toMatch(/^\/capsule\/t\d\?onglet=experiences$/)
  })

  it('beaucoup de capsules, peu de pratique : priorité au tatami', () => {
    const exps = lib.slice(0, 6).map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, rating: 4, experienced_on: '2026-12-05' }))
    expect(run([], exps)[0].kind).toBe('train')
  })

  it('technique insuffisamment évaluée : consolidation proposée avec ses XP', () => {
    const exps = [experience({ id: 'e', owner_id: ME, technique_id: 't3', rating: 2, experienced_on: '2026-11-20' })]
    const c = run(hours(2), exps).find((x) => x.kind === 'consolidate')!
    expect(c.title).toMatch(/Tech 3/)
    expect(c.xp).toBe(`+${XP_RULES.perConsolidation} XP`)
    expect(c.to).toBe('/capsule/t3?onglet=experiences')
  })

  it('pas de consolidation proposée sur une technique déjà pratiquée aujourd’hui', () => {
    const exps = [experience({ id: 'e', owner_id: ME, technique_id: 't3', rating: 2, experienced_on: today })]
    expect(run(hours(2), exps).some((x) => x.kind === 'consolidate')).toBe(false)
  })

  it('séance incomplète : renseigner la durée, lien direct vers la séance', () => {
    const a = run([session({ id: 'inc', owner_id: ME, session_date: '2026-12-02', duration_min: null })])
    const s = a.find((x) => x.kind === 'session')!
    expect(s.to).toBe('/journal#seance-inc')
    expect(s.xp).toBe(`+${XP_RULES.perHour} XP / heure`)
  })

  it('proche du prochain statut : l’action utile est mise en avant et le statut est nommé', () => {
    const a = run(hours(14))
    expect(a[0].kind).toBe('capsule')
    expect(a[0].benefit).toMatch(/Fighter/)
  })
})

describe('À toi de jouer — variété', () => {
  it('une action par type tant que d’autres types sont disponibles', () => {
    const exps = [experience({ id: 'e', owner_id: ME, technique_id: 't3', rating: 2, experienced_on: '2026-11-20' })]
    const a = run([...hours(9), session({ id: 'inc', owner_id: ME, session_date: '2026-11-30', duration_min: null })], exps)
    expect(new Set(a.map((x) => x.kind)).size).toBe(3)
    expect(a.map((x) => x.kind)).toContain('session')
  })
})
