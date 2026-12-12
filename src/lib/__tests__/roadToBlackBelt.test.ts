// ESG-0102 — Road to Black Belt : moteur de calcul (ordre PO du 11/12/2026, sections 3, 4 et 10).
import { describe, expect, it } from 'vitest'
import { RTBB_STAGES, formatRtbb, roadToBlackBelt, techniqueMastery } from '../roadToBlackBelt'
import type { CrossRef, ReferenceTechnique, Technique, TechniqueAssessment } from '../../types'

const ME = 'u1'
let n = 0
const ref = (family: string, belt: string, o: Partial<ReferenceTechnique> = {}): ReferenceTechnique => {
  n += 1
  return { id: `r${n}`, name: `${family} ${belt} ${n}`, aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: 'Base JJB',
    source_url: null, belt_level: belt, created_at: '', kind: 'technique', family, evaluable: true, canonical_key: `ck${n}`, ...o }
}
type W = { refs: ReferenceTechnique[]; techniques: Technique[]; crossRefs: CrossRef[]; assessments: TechniqueAssessment[] }
const world = (): W => ({ refs: [], techniques: [], crossRefs: [], assessments: [] })
const tech = (id: string): Technique => ({ id, owner_id: ME, name: id, category: null } as Technique)
/** Relie une technique personnelle à la fiche et la note (efficacité, facilité, préférence). */
function rate(w: W, r: ReferenceTechnique, efficacy: number | null, ease: number | null, preference: number | null = 3, user = ME, techId = `t-${r.id}-${user}`) {
  w.techniques.push(tech(techId))
  w.crossRefs.push({ id: `x-${techId}`, owner_id: user, technique_id: techId, reference_id: r.id, relation: 'identique', note: null, created_at: '' })
  w.assessments.push({ user_id: user, technique_id: techId, efficacy, ease, preference, experience: null, difficulty: null, updated_at: '' })
}
const run = (w: W) => roadToBlackBelt({ references: w.refs, techniques: w.techniques, crossRefs: w.crossRefs, assessments: w.assessments, me: ME })
const add = (w: W, family: string, belt: string, k: number) => Array.from({ length: k }, () => { const r = ref(family, belt); w.refs.push(r); return r })
/** Programme complet : 2 familles par grade blanche → marron, 1 fiche noire. */
function program() {
  const w = world()
  const g = {
    blanche: [...add(w, 'Combat debout', 'blanche', 2), ...add(w, 'Gardes', 'blanche', 2)],
    bleue: [...add(w, 'Combat debout', 'bleue', 2), ...add(w, 'Gardes', 'bleue', 2)],
    violette: add(w, 'Gardes', 'violette', 2),
    marron: add(w, 'Soumissions', 'marron', 2),
    noire: add(w, 'Soumissions', 'noire', 1),
  }
  return { w, g }
}

describe('techniqueMastery', () => {
  it('M = (efficacité + facilité) / 2 ; la préférence n’intervient pas ; null si une note manque', () => {
    expect(techniqueMastery({ efficacy: 5, ease: 4, preference: 1 })).toBe(4.5)
    expect(techniqueMastery({ efficacy: 5, ease: null, preference: 5 })).toBeNull()
  })
})

describe('Road to Black Belt', () => {
  it('paliers pédagogiques 0 / 20 / 45 / 75 / 100, marron et noire en deux sous-étapes égales', () => {
    expect(RTBB_STAGES.map((s) => [s.belt, s.from, s.to])).toEqual([['blanche', 0, 20], ['bleue', 20, 45], ['violette', 45, 75], ['marron', 75, 87.5], ['noire', 87.5, 100]])
  })
  it('débutant sans évaluation : score 0, aucun point faible, objectif = techniques à évaluer', () => {
    const { w } = program()
    const r = run(w)
    expect(r.score).toBe(0)
    expect(r.currentStage?.belt).toBe('blanche')
    expect(r.stages[0].families.every((f) => f.capital === 0 && f.evaluated === 0)).toBe(true)
    expect(r.objective?.techniques.every((t) => t.state === 'a_evaluer')).toBe(true)
    expect(r.weaknesses).toEqual([])
  })
  it('judoka fort en debout (même en bleue) mais sans garde : pas de saut de palier, objectif Gardes', () => {
    const { w, g } = program()
    for (const r of [...g.blanche.slice(0, 2), ...g.bleue.slice(0, 2)]) rate(w, r, 5, 5)
    const res = run(w)
    expect(res.stages[0].global).toBe(0.5)
    expect(res.stages[0].acquired).toBe(false)
    expect(res.score).toBe(20 * (0.5 / 0.8) + 25 * (0.5 / 0.8))
    expect(res.validatedUpTo).toBe(0)
    expect(res.stages[1].families.find((f) => f.family === 'Combat debout')?.capital).toBe(1)
    expect(res.objective).toMatchObject({ belt: 'blanche', family: 'Gardes', kind: 'famille' })
  })
  it('option A : capital global ≥ 80 % mais une famille < 50 % → amplitude acquise, palier non validé', () => {
    const w = world()
    const a = add(w, 'Combat debout', 'blanche', 1), b = add(w, 'Gardes', 'blanche', 1), c = add(w, 'Soumissions', 'blanche', 2)
    rate(w, a[0], 5, 5); rate(w, b[0], 5, 5); rate(w, c[0], 3, 2); rate(w, c[1], 3, 3)
    const res = run(w)
    expect(res.stages[0].global).toBeGreaterThanOrEqual(0.8)
    expect(res.stages[0].families.find((f) => f.family === 'Soumissions')!.capital).toBeLessThan(0.5)
    expect(res.stages[0].acquired).toBe(false)
    expect(res.score).toBe(20)
    expect(res.validatedUpTo).toBe(0)
  })
  it('combattant polyvalent : contribution = amplitude × min(1, global / 0,80)', () => {
    const { w, g } = program()
    for (const r of g.blanche) rate(w, r, 4, 4)
    const res = run(w)
    expect(res.stages[0].global).toBe(0.75)
    expect(res.score).toBe(0.75 / 0.8 * 20)
  })
  it('la préférence ne modifie pas le score (favorites peu maîtrisées, techniques maîtrisées peu appréciées)', () => {
    const a = program(); for (const r of a.g.blanche) rate(a.w, r, 4, 3, 5)
    const b = program(); for (const r of b.g.blanche) rate(b.w, r, 4, 3, 1)
    expect(run(a.w).score).toBe(run(b.w).score)
  })
  it('notes incomplètes : aucune contribution, jamais un point faible', () => {
    const { w, g } = program()
    rate(w, g.blanche[0], 5, null)
    const res = run(w)
    expect(res.score).toBe(0)
    expect(res.stages[0].families.find((f) => f.family === 'Combat debout')).toMatchObject({ capital: 0, evaluated: 0, incomplete: 1 })
    expect(res.weaknesses).toEqual([])
  })
  it('seuils exacts : global = 0,80 et famille = 0,50 suffisent ; juste en dessous, non', () => {
    const w = world()
    const a = add(w, 'Combat debout', 'blanche', 1), b = add(w, 'Gardes', 'blanche', 1), c = add(w, 'Soumissions', 'blanche', 2)
    rate(w, a[0], 5, 5); rate(w, b[0], 5, 5); rate(w, c[0], 3, 3); rate(w, c[1], 3, 3)
    const exact = run(w)
    expect(exact.stages[0].families.find((f) => f.family === 'Soumissions')?.capital).toBe(0.5)
    expect(exact.stages[0].acquired).toBe(true)
    const w2 = world()
    const d = add(w2, 'Combat debout', 'blanche', 1), e = add(w2, 'Soumissions', 'blanche', 5)
    rate(w2, d[0], 5, 5); [3, 3, 4, 4, 3].forEach((v, k) => rate(w2, e[k], v, v))
    const r2 = run(w2)
    expect(r2.stages[0].global).toBeCloseTo(0.8, 12)
    expect(r2.stages[0].global).toBeGreaterThanOrEqual(0.8)
    expect(r2.stages[0].acquired).toBe(true)
    const w3 = world()
    const f = add(w3, 'Combat debout', 'blanche', 1), h = add(w3, 'Gardes', 'blanche', 2)
    rate(w3, f[0], 5, 5); rate(w3, h[0], 3, 3); rate(w3, h[1], 3, 2)
    const below = run(w3)
    expect(below.stages[0].acquired).toBe(false)
    expect(below.score).toBeLessThan(20)
  })
  it('franchissement cumulatif : blanche et bleue acquises → score dans le parcours violet', () => {
    const { w, g } = program()
    for (const r of [...g.blanche, ...g.bleue]) rate(w, r, 5, 5)
    rate(w, g.violette[0], 5, 5)
    const res = run(w)
    expect(res.stages.slice(0, 2).every((s) => s.acquired)).toBe(true)
    expect(res.currentStage?.belt).toBe('violette')
    expect(res.score).toBe(45 + Math.min(1, 0.5 / 0.8, 0.5 / 0.5) * 30)
    expect(res.score).toBeGreaterThan(45)
    expect(res.score).toBeLessThan(75)
  })
  it('option A (DT 12/12) : compétences avancées valorisées dans le score, sans validation de palier ni saut', () => {
    const { w, g } = program()
    for (const r of [...g.bleue, ...g.violette, ...g.marron]) rate(w, r, 5, 5)
    const res = run(w)
    expect(res.stages[1].global).toBe(1)
    expect(res.stages[1].acquired).toBe(false)
    expect(res.score).toBe(25 + 30 + 12.5)
    expect(res.validatedUpTo).toBe(0)
    expect(res.currentStage?.belt).toBe('blanche')
  })
  it('famille absente d’un grade : non pénalisée (moyenne des seules familles représentées)', () => {
    const { w, g } = program()
    for (const r of [...g.blanche, ...g.bleue]) rate(w, r, 5, 5)
    for (const r of g.violette) rate(w, r, 5, 5)
    const res = run(w)
    expect(res.stages[2].families.map((f) => f.family)).toEqual(['Gardes'])
    expect(res.stages[2].acquired).toBe(true)
  })
  it('score borné : 100 au maximum quand tout est acquis, jamais négatif', () => {
    const { w, g } = program()
    for (const r of Object.values(g).flat()) rate(w, r, 5, 5)
    expect(run(w).score).toBe(100)
    const low = program(); for (const r of low.g.blanche) rate(low.w, r, 1, 1)
    expect(run(low.w).score).toBe(0)
  })
  it('les deux sous-étapes marron et noire respectent séparément les seuils', () => {
    const { w, g } = program()
    for (const r of [...g.blanche, ...g.bleue, ...g.violette, ...g.marron]) rate(w, r, 5, 5)
    const res = run(w)
    expect(res.stages[3].acquired).toBe(true)
    expect(res.currentStage?.belt).toBe('noire')
    expect(res.score).toBe(87.5)
  })
  it('référentiel sans fiche noire : sous-étape non calculable, score plafonné à 87,5 et signalé', () => {
    const { w, g } = program()
    w.refs = w.refs.filter((r) => r.belt_level !== 'noire')
    for (const r of [...g.blanche, ...g.bleue, ...g.violette, ...g.marron]) rate(w, r, 5, 5)
    const res = run(w)
    expect(res.score).toBe(87.5)
    expect(res.stages[4].computable).toBe(false)
    expect(res.limits).toContain('Aucune technique de ceinture noire dans le référentiel : la sous-étape 87,5–100 n’est pas calculable.')
  })
  it('aucun faux franchissement par arrondi : affichage tronqué, palier seulement si acquis', () => {
    expect(formatRtbb(19.96)).toBe('19,9')
    expect(formatRtbb(20)).toBe('20,0')
    expect(formatRtbb(0)).toBe('0,0')
    const { w, g } = program()
    rate(w, g.blanche[0], 5, 5); rate(w, g.blanche[1], 5, 5); rate(w, g.blanche[2], 5, 4); rate(w, g.blanche[3], 4, 5)
    const res = run(w)
    expect(res.stages[0].acquired).toBe(true)
    expect(res.score).toBe(20)
  })
  it('exclut les principes, les fiches non évaluables et les doublons canoniques', () => {
    const w = world()
    const [a] = add(w, 'Gardes', 'blanche', 1)
    w.refs.push(ref('Gardes', 'blanche', { kind: 'principe' }), ref('Gardes', 'blanche', { evaluable: false }), ref('Gardes', 'blanche', { canonical_key: a.canonical_key }))
    rate(w, a, 5, 5)
    const res = run(w)
    expect(res.stages[0].families[0]).toMatchObject({ family: 'Gardes', total: 1, capital: 1 })
  })
  it('isolation : seules les notes de l’utilisateur courant comptent', () => {
    const { w, g } = program()
    for (const r of g.blanche) rate(w, r, 5, 5, 3, 'autre')
    expect(run(w).score).toBe(0)
  })
  it('plusieurs techniques reliées à une fiche : la meilleure maîtrise est retenue', () => {
    const w = world()
    const [a] = add(w, 'Gardes', 'blanche', 1)
    rate(w, a, 2, 2, 3, ME, 'faible'); rate(w, a, 5, 5, 3, ME, 'forte')
    expect(run(w).stages[0].global).toBe(1)
  })
})
