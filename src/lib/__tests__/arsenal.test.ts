// ESG-0102 — Préférence et arsenal personnel (ordre PO du 11/12/2026, section 6).
import { describe, expect, it } from 'vitest'
import { arsenalCategory, personalArsenal } from '../arsenal'

const n = (efficacy: number | null, ease: number | null, preference: number | null) => ({ efficacy, ease, preference })

describe('arsenalCategory', () => {
  it('Mes armes : moyenne des 3 critères ≥ 4 (seuil exact 4 inclus)', () => {
    expect(arsenalCategory(n(4, 4, 4))).toMatchObject({ category: 'arme', axe: false, ecartee: false })
    expect(arsenalCategory(n(5, 5, 2)).category).toBe('arme')
  })
  it('Mon potentiel : préférence ≥ 4 et maîtrise < 4 (favorite peu maîtrisée)', () => {
    expect(arsenalCategory(n(3, 4, 4)).category).toBe('potentiel')
    expect(arsenalCategory(n(2, 2, 5))).toMatchObject({ category: 'potentiel', axe: true })
  })
  it('Mes acquis : maîtrise ≥ 4 et préférence ≤ 2 (maîtrisée peu appréciée)', () => {
    expect(arsenalCategory(n(5, 4, 2)).category).toBe('acquis')
    expect(arsenalCategory(n(4, 5, 2)).category).toBe('acquis')
  })
  it('axe d’amélioration : moyenne ≤ 3 (seuil exact 3 inclus) sauf préférence < 2', () => {
    expect(arsenalCategory(n(3, 3, 3))).toMatchObject({ category: 'non_prioritaire', axe: true, ecartee: false })
    expect(arsenalCategory(n(4, 3, 3))).toMatchObject({ axe: false })
  })
  it('moyenne ≤ 3 et préférence < 2 : écartée de l’arsenal (jamais un axe), sans suppression', () => {
    expect(arsenalCategory(n(3, 3, 1))).toMatchObject({ category: 'ecartee', axe: false, ecartee: true })
    expect(arsenalCategory(n(4, 4, 1))).toMatchObject({ category: 'ecartee', ecartee: true })
  })
  it('notes incomplètes : pas de classement', () => {
    expect(arsenalCategory(n(4, null, 5)).category).toBe('incomplete')
    expect(arsenalCategory(undefined).category).toBe('incomplete')
  })
})

describe('personalArsenal', () => {
  it('regroupe mes techniques notées ; les techniques écartées restent listées', () => {
    const techniques = [{ id: 'a', name: 'Armlock' }, { id: 'b', name: 'Balayage' }, { id: 'c', name: 'Clé de pied' }, { id: 'd', name: 'Double leg' }, { id: 'e', name: 'Estocada' }]
    const assessments = [
      { user_id: 'u1', technique_id: 'a', efficacy: 5, ease: 5, preference: 5 }, { user_id: 'u1', technique_id: 'b', efficacy: 3, ease: 3, preference: 5 },
      { user_id: 'u1', technique_id: 'c', efficacy: 5, ease: 4, preference: 1 }, { user_id: 'u1', technique_id: 'd', efficacy: 2, ease: 2, preference: 1 },
      { user_id: 'autre', technique_id: 'e', efficacy: 5, ease: 5, preference: 5 },
    ]
    const g = personalArsenal({ techniques, assessments: assessments as never, me: 'u1' })
    expect(g.arme.map((t) => t.name)).toEqual(['Armlock'])
    expect(g.potentiel.map((t) => t.name)).toEqual(['Balayage'])
    expect(g.acquis.map((t) => t.name)).toEqual(['Clé de pied'])
    expect(g.ecartee.map((t) => t.name)).toEqual(['Double leg'])
    expect(g.non_prioritaire).toEqual([])
  })
})
