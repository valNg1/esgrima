// ESG-0102 v2 — catégories de l'arsenal (pré-revue PO du 12/12/2026, sections 4 et 5).
import { describe, expect, it } from 'vitest'
import { arsenalCategory, developCandidates, personalArsenal } from '../arsenal'

const n = (efficacy: number | null, ease: number | null, preference: number | null) => ({ efficacy, ease, preference })

describe('arsenalCategory', () => {
  it('scoring PO : ≥ 4 point fort, ≥ 3 et < 4 potentiel, < 3 point faible (seuils exacts, avant arrondi)', () => {
    expect(arsenalCategory(n(4, 4, 4)).tier).toBe('fort')
    expect(arsenalCategory(n(3, 3, 3)).tier).toBe('potentiel')
    expect(arsenalCategory(n(4, 4, 3)).tier).toBe('potentiel')
    expect(arsenalCategory(n(3, 3, 2)).tier).toBe('faible')
  })
  it('exclusion conservée séparément : moyenne ≤ 3 et préférence < 2 = écartée (ni potentiel ni point faible)', () => {
    expect(arsenalCategory(n(3, 3, 1))).toMatchObject({ tier: 'ecartee', ecartee: true })
    expect(arsenalCategory(n(2, 2, 1))).toMatchObject({ tier: 'ecartee' })
    expect(arsenalCategory(n(5, 4, 1))).toMatchObject({ tier: 'potentiel', ecartee: false })
  })
  it('personnalisation par préférence : acquis (maîtrise ≥ 4, préférence ≤ 2), non prioritaire (préférence ≤ 2, ni acquis ni écartée)', () => {
    expect(arsenalCategory(n(5, 4, 2))).toMatchObject({ tier: 'potentiel', acquis: true, nonPrioritaire: false })
    expect(arsenalCategory(n(5, 5, 2))).toMatchObject({ tier: 'fort', acquis: true })
    expect(arsenalCategory(n(4, 3, 2))).toMatchObject({ tier: 'potentiel', acquis: false, nonPrioritaire: true })
    expect(arsenalCategory(n(3, 3, 1))).toMatchObject({ acquis: false, nonPrioritaire: false })
    expect(arsenalCategory(n(4, 4, 5))).toMatchObject({ acquis: false, nonPrioritaire: false })
  })
  it('notes incomplètes : non évaluée', () => {
    expect(arsenalCategory(n(4, null, 5)).tier).toBe('non_evaluee')
    expect(arsenalCategory(undefined).tier).toBe('non_evaluee')
  })
})

describe('personalArsenal', () => {
  const techniques = ['Armlock', 'Balayage', 'Clé de pied', 'Double leg', 'Estocada', 'Frappe'].map((name, i) => ({ id: 'abcdef'[i], name }))
  const assessments = [
    { user_id: 'u1', technique_id: 'a', efficacy: 5, ease: 5, preference: 5 }, { user_id: 'u1', technique_id: 'b', efficacy: 3, ease: 3, preference: 5 },
    { user_id: 'u1', technique_id: 'c', efficacy: 5, ease: 4, preference: 1 }, { user_id: 'u1', technique_id: 'd', efficacy: 2, ease: 2, preference: 1 },
    { user_id: 'u1', technique_id: 'e', efficacy: 2, ease: 2, preference: 3 }, { user_id: 'u1', technique_id: 'f', efficacy: 4, ease: null, preference: 3 },
  ]
  const g = personalArsenal({ techniques, assessments: assessments as never })
  it('six catégories issues des évaluations, cohérentes avec le scoring', () => {
    expect(g.fort.map((t) => t.name)).toEqual(['Armlock'])
    expect(g.potentiel.map((t) => t.name)).toEqual(['Balayage', 'Clé de pied'])
    expect(g.faible.map((t) => t.name)).toEqual(['Estocada'])
    expect(g.ecartee.map((t) => t.name)).toEqual(['Double leg'])
    expect(g.acquis.map((t) => t.name)).toEqual(['Clé de pied'])
    expect(g.non_prioritaire).toEqual([])
    expect(g.evaluated).toBe(5)
  })
  it('chaque entrée garde ses notes pour l’affichage', () => {
    expect(g.fort[0]).toMatchObject({ id: 'a', efficacy: 5, ease: 5, preference: 5, score: 5, mastery: 5 })
  })
  it('Développer mon jeu : préférence ≥ 4 et maîtrise < 4', () => {
    expect(developCandidates(g).map((t) => t.name)).toEqual(['Balayage'])
  })
})
