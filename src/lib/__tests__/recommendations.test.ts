// ESG-0102 — « À toi de jouer » : au plus trois recommandations (ordre PO du 11/12/2026, section 7).
import { describe, expect, it } from 'vitest'
import { recommendations } from '../recommendations'
import type { RtbbResult } from '../roadToBlackBelt'

const empty = { arme: [], potentiel: [], acquis: [], non_prioritaire: [], ecartee: [] }
const rtbb = (techniques: { referenceId: string; name: string; state: 'a_evaluer' | 'a_completer' | 'a_consolider'; mastery: number | null; linkedTechniqueIds: string[] }[] = []): RtbbResult => ({
  score: 0, stages: [], limits: [], weaknesses: [],
  currentStage: { belt: 'blanche', from: 0, to: 20, computable: true, families: [], global: 0.2, weakest: null, acquired: false, ratio: 0, techniques: [] },
  objective: techniques.length ? { belt: 'blanche', family: 'Gardes', kind: 'famille', capital: 0.25, threshold: 0.5, techniques } : null,
})
const progress = (o: Partial<{ badges: unknown[]; towardStripe: number; nextGoals: { id: string; name: string; missing: string[] }[]; reinforce: { id: string; name: string; weak: string[] }[] }> = {}) =>
  ({ badges: [], towardStripe: 0, nextGoals: [], reinforce: [], ...o })

describe('recommendations', () => {
  it('débutant : aucune recommandation inventée, seulement les fondamentaux à évaluer', () => {
    const r = recommendations({ arsenal: empty, rtbb: rtbb([{ referenceId: 'r1', name: 'La garde fermée', state: 'a_evaluer', mastery: null, linkedTechniqueIds: [] }]), progress: progress(), preferences: new Map() })
    expect(r.map((x) => x.id)).toEqual(['fondamentaux'])
    expect(r[0].title).toMatch(/évalue «\s+la garde fermée\s+»/i)
    expect(r[0].to).toBe('/bagage?famille=Gardes&grade=blanche')
  })
  it('sans données ni objectif : liste vide', () => {
    expect(recommendations({ arsenal: empty, rtbb: rtbb(), progress: progress(), preferences: new Map() })).toEqual([])
  })
  it('A. Développer mon jeu : préférence ≥ 4 et maîtrise < 4, la plus appréciée puis la plus proche de 4', () => {
    const arsenal = { ...empty, potentiel: [{ id: 'a', name: 'Berimbolo', score: 3.7, mastery: 3.5, preference: 4, axe: false }, { id: 'b', name: 'X-guard', score: 3.3, mastery: 2.5, preference: 5, axe: false }] }
    const [first] = recommendations({ arsenal, rtbb: rtbb(), progress: progress(), preferences: new Map() })
    expect(first).toMatchObject({ id: 'jeu', to: '/capsule/b' })
    expect(first.title).toMatch(/x-guard/i)
  })
  it('B. ne propose pas en priorité une technique peu appréciée ; sinon le justifie', () => {
    const techniques = [{ referenceId: 'r1', name: 'Kimura', state: 'a_consolider' as const, mastery: 2, linkedTechniqueIds: ['k'] }, { referenceId: 'r2', name: 'Triangle', state: 'a_consolider' as const, mastery: 2.5, linkedTechniqueIds: ['t'] }]
    const prefs = new Map([['k', 1], ['t', 4]])
    expect(recommendations({ arsenal: empty, rtbb: rtbb(techniques), progress: progress(), preferences: prefs })[0].title).toMatch(/triangle/i)
    const only = recommendations({ arsenal: empty, rtbb: rtbb(techniques.slice(0, 1)), progress: progress(), preferences: prefs })[0]
    expect(only.title).toMatch(/kimura/i)
    expect(only.note).toMatch(/peu appréciée.*nécessaire au palier/i)
  })
  it('C. Prochaine distinction : badge Expert le plus proche, sur données réelles', () => {
    const r = recommendations({ arsenal: empty, rtbb: rtbb(), progress: progress({ badges: [1, 2], towardStripe: 2, nextGoals: [{ id: 'g', name: 'Guillotine', missing: ['Expérience'] }] }), preferences: new Map() })
    expect(r).toEqual([expect.objectContaining({ id: 'distinction', to: '/capsule/g' })])
    expect(r[0].kpi).toBe('2 badges · encore 3 avant la prochaine stripe')
    expect(r[0].title).toMatch(/badge expert.*guillotine/i)
  })
  it('C ignore une technique peu appréciée quand une autre est disponible', () => {
    const r = recommendations({ arsenal: empty, rtbb: rtbb(), preferences: new Map([['g', 1], ['h', 3]]),
      progress: progress({ nextGoals: [{ id: 'g', name: 'Guillotine', missing: ['Expérience'] }, { id: 'h', name: 'Heel hook', missing: ['Efficacité'] }] }) })
    expect(r[0].title).toMatch(/heel hook/i)
  })
  it('au plus trois recommandations, dans l’ordre A, B, C', () => {
    const arsenal = { ...empty, potentiel: [{ id: 'a', name: 'Berimbolo', score: 3.7, mastery: 3.5, preference: 4, axe: false }] }
    const r = recommendations({ arsenal, rtbb: rtbb([{ referenceId: 'r1', name: 'Kimura', state: 'a_evaluer', mastery: null, linkedTechniqueIds: [] }]),
      progress: progress({ nextGoals: [{ id: 'g', name: 'Guillotine', missing: ['Expérience'] }] }), preferences: new Map() })
    expect(r.map((x) => x.id)).toEqual(['jeu', 'fondamentaux', 'distinction'])
  })
})
