// Arbitrage DT/PO du 09/12/2026 : l'Arsenal est la source unique ; trois axes Facilité, Efficacité, Expérience.
import { describe, expect, it } from 'vitest'
import type { TechniqueAssessment } from '../../types'
import { AXES, arsenalProgress, evaluationStatus, styleSummary } from '../evaluation'

const a = (technique_id: string, ease: number | null, efficacy: number | null, experience: number | null, extra: Partial<TechniqueAssessment> = {}) =>
  ({ user_id: 'u', technique_id, ease, efficacy, experience, difficulty: null, preference: null, updated_at: 'x', ...extra }) as TechniqueAssessment
const techniques = ['A', 'B', 'C', 'D', 'E', 'F', 'G'].map((n, i) => ({ id: n.toLowerCase(), name: `Tech ${n}`, category: i % 2 ? 'Gardes' : 'Soumissions' }))

describe('axes et jalons 1 à 5', () => {
  it('trois axes dans l’ordre Facilité, Efficacité, Expérience, cinq jalons chacun, 4 et 5 positifs', () => {
    expect(AXES.map((x) => [x.key, x.label])).toEqual([['ease', 'Facilité'], ['efficacy', 'Efficacité'], ['experience', 'Expérience']])
    AXES.forEach((x) => expect(x.levels).toHaveLength(5))
    expect(AXES[0].levels[4]).toMatch(/très facile/i)
    expect(AXES[0].levels[0]).toMatch(/très difficile/i)
    expect(AXES[2].levels[4]).toMatch(/au moins 5 fois/i)
  })
})

describe('statut d’une technique évaluée', () => {
  it('badge si les trois axes valent 4 ou 5', () => {
    expect(evaluationStatus(a('a', 4, 5, 4))).toBe('badge')
  })
  it('à renforcer dès qu’un axe noté est inférieur à 4, même si les autres manquent', () => {
    expect(evaluationStatus(a('a', 5, 3, 5))).toBe('reinforce')
    expect(evaluationStatus(a('a', null, 2, null))).toBe('reinforce')
  })
  it('à compléter si aucun axe n’est faible mais qu’un axe manque', () => {
    expect(evaluationStatus(a('a', null, 4, null))).toBe('incomplete')
    expect(evaluationStatus(a('a', 4, 4, null))).toBe('incomplete')
  })
  it('non évaluée sans aucune note sur les trois axes ; les anciennes notes difficulté/préférence ne comptent pas', () => {
    expect(evaluationStatus(undefined)).toBe('unrated')
    expect(evaluationStatus(a('a', null, null, null, { difficulty: 4, preference: 5 }))).toBe('unrated')
  })
})

describe('progression calculée depuis l’Arsenal', () => {
  const notes = [a('a', 4, 4, 4), a('b', 5, 5, 5), a('c', 4, 5, 4), a('d', 4, 4, 5), a('e', 5, 4, 4), a('f', 4, 3, null), a('g', null, 4, null)]
  it('badges, points forts et stripe : cinq badges distincts = une stripe', () => {
    const p = arsenalProgress(notes, techniques)
    expect(p.badges.map((t) => t.name)).toEqual(['Tech B', 'Tech C', 'Tech D', 'Tech E', 'Tech A'])
    expect(p.stripes).toBe(1)
    expect(p.towardStripe).toBe(0)
    expect(p.badges[0]).toMatchObject({ ease: 5, efficacy: 5, experience: 5 })
  })
  it('à renforcer : axes faibles nommés ; à compléter : axes manquants nommés', () => {
    const p = arsenalProgress(notes, techniques)
    expect(p.reinforce.map((t) => [t.name, t.weak])).toEqual([['Tech F', ['Efficacité']]])
    expect(p.incomplete.map((t) => [t.name, t.missing])).toEqual([['Tech G', ['Facilité', 'Expérience']]])
  })
  it('quatre badges : aucune stripe, encore un badge', () => {
    const p = arsenalProgress(notes.slice(1, 5), techniques)
    expect([p.stripes, p.towardStripe]).toEqual([0, 4])
  })
  it('prochains badges : techniques à compléter sans axe faible, les plus avancées d’abord', () => {
    const p = arsenalProgress([a('a', 4, 4, null), a('b', null, 5, null), a('c', 2, 5, 5)], techniques)
    expect(p.nextGoals.map((t) => [t.name, t.missing])).toEqual([['Tech A', ['Expérience']], ['Tech B', ['Facilité', 'Expérience']]])
  })
  it('ignore les notes d’une technique absente de l’arsenal et ne compte aucune tentative ni réussite', () => {
    const p = arsenalProgress([a('zz', 5, 5, 5)], techniques)
    expect(p.badges).toEqual([])
    expect(p.stripes).toBe(0)
  })
  it('sans aucune note : tout est vide', () => {
    expect(arsenalProgress([], techniques)).toMatchObject({ badges: [], reinforce: [], incomplete: [], nextGoals: [], stripes: 0, towardStripe: 0 })
  })
})

describe('synthèse du style de combat', () => {
  it('familles des points forts et des techniques à renforcer', () => {
    const p = arsenalProgress([a('a', 4, 4, 4), a('c', 5, 5, 5), a('b', 4, 4, 4), a('d', 2, 4, 4)], techniques)
    expect(styleSummary(p)).toEqual({ strong: [{ family: 'Soumissions', count: 2 }, { family: 'Gardes', count: 1 }], weak: [{ family: 'Gardes', count: 1 }] })
  })
  it('aucune technique évaluée : rien d’inventé', () => {
    expect(styleSummary(arsenalProgress([], techniques))).toEqual({ strong: [], weak: [] })
  })
})
