// ESG-0102 — Ma conquête technique : un carré par fiche, 8 familles, couleurs, écartées, liste filtrable (section 5).
import { describe, expect, it } from 'vitest'
import { beltReading, conquest, familyRows, filterRows } from '../conquest'
import { buildMatrix } from '../matrix'
import type { CrossRef, ReferenceTechnique, TechniqueAssessment } from '../../types'

const ref = (id: string, family: string, belt: string): ReferenceTechnique => ({ id, name: id, aliases: [], category: null, technique_type: null, position_start: null, description: null,
  source_label: 'Base JJB', source_url: null, belt_level: belt, created_at: '', kind: 'technique', family, evaluable: true, canonical_key: id })
const link = (t: string, r: string): CrossRef => ({ id: t + r, owner_id: 'u1', technique_id: t, reference_id: r, relation: 'identique', note: null, created_at: '' })
const a = (t: string, efficacy: number | null, ease: number | null, preference: number | null): TechniqueAssessment => ({ user_id: 'u1', technique_id: t, efficacy, ease, preference, experience: null, difficulty: null, updated_at: '' })
const refs = [ref('vert', 'Gardes', 'blanche'), ref('orange', 'Gardes', 'blanche'), ref('rouge', 'Gardes', 'bleue'), ref('ecart', 'Gardes', 'bleue'), ref('gris', 'Gardes', 'violette'), ref('incomplet', 'Soumissions', 'blanche')]
const techniques = ['v', 'o', 'r', 'e', 'i'].map((id) => ({ id, name: `T-${id}` }))
const crossRefs = [link('v', 'vert'), link('o', 'orange'), link('r', 'rouge'), link('e', 'ecart'), link('i', 'incomplet')]
const assessments = [a('v', 4, 4, 4), a('o', 4, 3, 4), a('r', 3, 3, 3), a('e', 3, 3, 1), a('i', 5, null, null)]
const matrix = buildMatrix({ references: refs, crossRefs, assessments, techniques })

describe('conquest', () => {
  it('8 familles dans l’ordre Debout → Soumissions, compteur évaluées / total réel', () => {
    const c = conquest(matrix)
    expect(c.map((f) => f.label)).toEqual(['Debout', 'Gardes', 'Passages', 'Renversements', 'Contrôles', 'Dos', 'Défenses', 'Soumissions'])
    expect(c.find((f) => f.label === 'Gardes')).toMatchObject({ evaluated: 4, total: 5 })
    expect(c.find((f) => f.label === 'Soumissions')).toMatchObject({ evaluated: 0, total: 1 })
    expect(c.find((f) => f.label === 'Debout')).toMatchObject({ evaluated: 0, total: 0 })
  })
  it('couleurs (scoring PO 12/12) : vert ≥ 4, orange ≥ 3 et < 4 (seuil exact 3 inclus), rouge < 3, gris non évaluée ; écartée identifiée', () => {
    const squares = conquest(matrix).find((f) => f.label === 'Gardes')!.squares
    expect(Object.fromEntries(squares.map((s) => [s.referenceId, s.color]))).toEqual({ vert: 'vert', orange: 'orange', rouge: 'orange', ecart: 'hachure', gris: 'gris' })
    expect(squares.filter((s) => s.ecartee).map((s) => s.referenceId)).toEqual(['ecart'])
  })
})

describe('familyRows et filterRows', () => {
  const rows = familyRows(matrix, 'Gardes', { pending: {}, errors: {} })
  it('liste complète de la famille, techniques reliées et fiches non reliées, notables', () => {
    expect(rows.map((r) => r.name)).toEqual(['T-v', 'T-o', 'T-r', 'T-e', 'gris'])
    expect(rows.find((r) => r.name === 'gris')).toMatchObject({ linked: false, referenceId: 'gris', family: 'Gardes', belt: 'violette', evalState: 'non_evaluee' })
    expect(rows.find((r) => r.name === 'T-e')).toMatchObject({ tier: 'hors_axes', preference: 1, belt: 'bleue', evalState: 'evaluee' })
  })
  it('filtres ceinture, état d’évaluation et préférence', () => {
    expect(filterRows(rows, { belt: 'bleue', state: 'toutes', preference: 'toutes' }).map((r) => r.name)).toEqual(['T-r', 'T-e'])
    expect(filterRows(rows, { belt: 'toutes', state: 'non_evaluee', preference: 'toutes' }).map((r) => r.name)).toEqual(['gris'])
    expect(filterRows(rows, { belt: 'toutes', state: 'toutes', preference: 'favorites' }).map((r) => r.name)).toEqual(['T-v', 'T-o'])
    expect(filterRows(rows, { belt: 'toutes', state: 'toutes', preference: 'faibles' }).map((r) => r.name)).toEqual(['T-e'])
    expect(filterRows(rows, { belt: 'toutes', state: 'toutes', preference: 'non_notee' }).map((r) => r.name)).toEqual(['gris'])
    expect(filterRows(rows, { belt: 'toutes', state: 'toutes', preference: 'neutres' }).map((r) => r.name)).toEqual(['T-r'])
  })
  it('état « incomplète » pour une note partielle', () => {
    const s = familyRows(matrix, 'Soumissions', { pending: {}, errors: {} })
    expect(filterRows(s, { belt: 'toutes', state: 'incomplete', preference: 'toutes' }).map((r) => r.name)).toEqual(['T-i'])
  })
})

describe('contrôle UAT PO du 12/12 — techniques notées non rattachées au référentiel', () => {
  const own = [{ id: 'n1', name: 'Passage en demi-garde', category: 'Gardes' }, { id: 'n2', name: 'Lean arm', category: 'Gardes' }, { id: 'n3', name: 'Jamais notée', category: 'Gardes' }, { id: 'n4', name: 'Écartée maison', category: 'Gardes' }]
  const notes = [a('n1', 4, 4, 4), a('n2', 3, 2, 3), a('n4', 2, 2, 1)]
  const c = conquest(matrix, { techniques: own, assessments: notes })
  it('chaque famille montre aussi les techniques notées hors référentiel, avec la même règle de couleur', () => {
    const g = c.find((f) => f.label === 'Gardes')!
    expect(g.extras.map((s) => [s.techniqueId, s.color, s.ecartee])).toEqual([['n1', 'vert', false], ['n2', 'rouge', false], ['n4', 'hachure', true]])
    expect(g).toMatchObject({ evaluated: 7, total: 8, outside: 3 })
  })
  it('une technique jamais notée ou rattachée au référentiel n’est pas comptée deux fois', () => {
    const g = conquest(matrix, { techniques: [...own, { id: 'v', name: 'T-v', category: 'Gardes' }], assessments: [...notes, a('v', 4, 4, 4)] }).find((f) => f.label === 'Gardes')!
    expect(g.extras.map((s) => s.techniqueId)).toEqual(['n1', 'n2', 'n4'])
  })
  it('la liste de la famille inclut ces techniques, notables, marquées hors référentiel', () => {
    const rows = familyRows(matrix, 'Gardes', { pending: {}, errors: {} }, { techniques: own, assessments: notes })
    expect(rows.slice(-3).map((r) => [r.name, r.referenceName, r.linked])).toEqual([['Passage en demi-garde', 'hors référentiel', true], ['Lean arm', 'hors référentiel', true], ['Écartée maison', 'hors référentiel', true]])
  })
})


describe('arbitrage UAT PO du 12/12 — barre de lecture des cinq ceintures', () => {
  const own = [{ id: 'n1', name: 'Hors réf', category: 'Gardes' }]
  const fam = conquest(matrix, { techniques: own, assessments: [a('n1', 4, 4, 4)] })
  const bar = beltReading(fam)
  it('cinq ceintures dans l’ordre, totaux = carrés du référentiel de ce grade dans toutes les familles', () => {
    expect(bar.belts.map((b) => b.belt)).toEqual(['blanche', 'bleue', 'violette', 'marron', 'noire'])
    for (const b of bar.belts) {
      const sq = fam.flatMap((f) => f.squares).filter((s) => s.belt === b.belt)
      expect(b).toMatchObject({ total: sq.length, evaluated: sq.filter((s) => s.score != null).length })
    }
  })
  it('techniques hors référentiel : comptées à part, sans grade attribué', () => {
    expect(bar.outside).toBe(1)
    expect(bar.belts.reduce((n, b) => n + b.total, 0)).toBe(fam.reduce((n, f) => n + f.squares.length, 0))
    expect(fam.flatMap((f) => f.extras)[0]).not.toHaveProperty('belt')
  })
  it('les carrés de chaque famille sont rangés par ceinture, de la blanche à la noire', () => {
    const order = ['blanche', 'bleue', 'violette', 'marron', 'noire']
    for (const f of fam) expect(f.squares.map((s) => order.indexOf(s.belt))).toEqual([...f.squares.map((s) => order.indexOf(s.belt))].sort((x, y) => x - y))
  })
})
