import { describe, it, expect } from 'vitest'
import { buildMissions } from '../fighterActions'
import { computeFighterXp, statusOf } from '../fighterXp'
import { garraWeek } from '../garra'
import { computeConquistas } from '../conquistas'
import { GARRA_DEFAULT_GOALS } from '../fighterConfig'
import { session, tech, experience } from '../../test/fixtures'
import type { Experience, TrainingSession } from '../../types'

const ME = 'me'
const today = '2026-12-06'
const lib = Array.from({ length: 12 }, (_, i) => tech({ id: `t${i}`, name: i === 0 ? 'Kimura' : `Tech ${i}`, created_at: `2026-11-${String(i + 1).padStart(2, '0')}T10:00:00Z` }))

function run(sessions: TrainingSession[] = [], experiences: Experience[] = [], opts: { rest?: boolean; goals?: typeof GARRA_DEFAULT_GOALS } = {}) {
  const xp = computeFighterXp({ sessions, experiences, techniques: lib, me: ME, today })
  const status = statusOf(xp)
  const garra = garraWeek({ sessions, experiences, techniques: lib, me: ME, today, goals: opts.goals ?? GARRA_DEFAULT_GOALS, rest: !!opts.rest })
  const conquistas = computeConquistas({ sessions, experiences, techniques: lib, me: ME, today, restWeeks: [] })
  return buildMissions({ sessions, experiences, techniques: lib, me: ME, today, xp, status, garra, conquistas })
}

describe('Chief of Staff — moteur de motivation (BORA TREINAR!)', () => {
  it('3 missions maximum, cliquables, chacune avec un bénéfice concret', () => {
    const m = run()
    expect(m.length).toBeGreaterThan(0)
    expect(m.length).toBeLessThanOrEqual(3)
    for (const x of m) {
      expect(x.to).toMatch(/^\//)
      expect(x.benefits.length).toBeGreaterThan(0)
      expect(x.benefits.join(' ')).toMatch(/pts|engagement|Accomplissement|Statut (Contender|Prospect|Prelim|Main Card|Top Contender|Champion)/)
    }
  })
  it('« Consolide Kimura et termine ta Garra de la semaine » quand seule la consolidation manque', () => {
    const sessions = [session({ id: 'a', owner_id: ME, session_date: '2026-12-01' }), session({ id: 'b', owner_id: ME, session_date: '2026-12-03' })]
    const exps = [experience({ id: '1', owner_id: ME, technique_id: 't0', experienced_on: '2026-11-10', rating: 2 }), experience({ id: '2', owner_id: ME, technique_id: 't5', experienced_on: '2026-12-02' })]
    const m = run(sessions, exps)
    expect(m[0].title).toBe('Consolide Kimura et complète ton engagement de la semaine')
    expect(m[0].benefits).toEqual(expect.arrayContaining(['+10 pts', '+25 % d’engagement']))
    expect(m[0].to).toBe('/capsule/t0?onglet=experiences')
  })
  it('« Encore 3 heures pour débloquer Cent heures » calculé sur les heures réelles', () => {
    const sessions = Array.from({ length: 65 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-11-0' + (1 + (i % 9)), duration_min: 90 }))
    const m = run(sessions, [], { rest: true })
    const cem = m.find((x) => x.goal === 'conquista' && /Cent heures/.test(x.title))
    expect(cem?.title).toBe('Encore 2,5 heures pour débloquer Cent heures')
  })
  it('nouvelle technique : « Découvre … pour enrichir ton Arsenal » : +100 une fois acquise (ARB-01)', () => {
    const m = run([session({ id: 'a', owner_id: ME, session_date: '2026-12-01' }), session({ id: 'b', owner_id: ME, session_date: '2026-12-02' })])
    const d = m.find((x) => x.to.startsWith('/capsule/'))!
    expect(d.title).toMatch(/^Découvre .+ pour enrichir ton Arsenal$/)
    expect(d.benefits).toContain('+100 pts une fois acquise')
  })
  it('semaine de repos : aucune mission Garra, aucune injonction', () => {
    const m = run([], [], { rest: true })
    expect(m.some((x) => x.goal === 'garra')).toBe(false)
    expect(m.map((x) => x.title).join(' ')).not.toMatch(/engagement/)
  })
  it('séance sans durée : la renseigner fait progresser (XP par heure réellement saisie)', () => {
    const m = run([session({ id: 'x', owner_id: ME, session_date: '2026-12-04', duration_min: null })])
    expect(m[0]).toMatchObject({ to: '/journal#seance-x' })
    expect(m[0].benefits).toContain('+10 pts / heure')
  })
  it('statut : points restants réels vers le prochain statut (revue PO 07/12 : plus de quota de techniques)', () => {
    const exps = lib.slice(0, 9).map((t, i) => experience({ id: `e${i}`, owner_id: ME, technique_id: t.id, experienced_on: '2026-11-20' }))
    const sessions = Array.from({ length: 70 }, (_, i) => session({ id: `s${i}`, owner_id: ME, session_date: '2026-11-15', duration_min: 90 }))
    const m = run(sessions, exps, { rest: true })
    const st = m.find((x) => x.goal === 'statut')
    expect(st?.title).toMatch(/^Encore 770 points d’expérience pour devenir Prospect$/)
  })
  it('jamais de mission pour un autre membre', () => {
    const m = run([session({ id: 'x', owner_id: 'autre', session_date: '2026-12-04', duration_min: null })])
    expect(m.some((x) => x.to.includes('seance-x'))).toBe(false)
  })
})
