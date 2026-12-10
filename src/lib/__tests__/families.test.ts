// ESG-0061 — Profil de combattant par grande famille JJB (spider chart).
import { describe, expect, it } from 'vitest'
import type { TechniqueAssessment } from '../../types'
import { arsenalProgress } from '../evaluation'
import { MAIN_FAMILIES, familyProfile, techniqueScore } from '../families'

const note = (technique_id: string, ease: number | null, efficacy: number | null, experience: number | null) =>
  ({ user_id: 'u', technique_id, ease, efficacy, experience, difficulty: null, preference: null, updated_at: 'x' }) as TechniqueAssessment
const techniques = [
  { id: 'k', name: 'Kimura', category: 'Soumissions' }, { id: 't', name: 'Triangle', category: 'Soumissions' },
  { id: 'p', name: 'Passage São Paulo', category: 'Passages de garde' }, { id: 'n', name: 'Non notée', category: 'Gardes' },
  { id: 'd', name: 'Drill', category: 'Drills' }, { id: 'x', name: 'Tour du monde', category: 'Transitions' }, { id: 'v', name: 'Sans famille', category: null },
]

describe('note d’une technique', () => {
  it('moyenne des axes notés, nulle sans note', () => {
    expect(techniqueScore({ ease: 4, efficacy: 5, experience: 3 })).toBe(4)
    expect(techniqueScore({ ease: null, efficacy: 3, experience: null })).toBe(3)
    expect(techniqueScore({ ease: null, efficacy: null, experience: null })).toBeNull()
  })
})

describe('profil par famille', () => {
  const p = familyProfile(arsenalProgress([note('k', 5, 5, 5), note('t', 3, 4, 2), note('p', null, 4, null), note('d', 5, 5, 5)], techniques).rows)
  it('huit axes dans l’ordre des familles JJB', () => {
    expect(p.axes.map((a) => a.family)).toEqual([...MAIN_FAMILIES])
  })
  it('valeur = moyenne des techniques évaluées de la famille (1 décimale)', () => {
    const sub = p.axes.find((a) => a.family === 'Soumissions')!
    expect(sub).toMatchObject({ value: 4, evaluated: 2, total: 2 })
    expect(p.axes.find((a) => a.family === 'Passages de garde')!.value).toBe(4)
  })
  it('famille sans évaluation : non évaluée, pas de zéro inventé', () => {
    expect(p.axes.find((a) => a.family === 'Gardes')).toMatchObject({ value: null, evaluated: 0, total: 1 })
    expect(p.axes.find((a) => a.family === 'Combat debout')).toMatchObject({ value: null, total: 0 })
  })
  it('Drills, Transitions et techniques sans famille sont à classer, hors spider chart', () => {
    expect(p.toClassify.map((t) => t.name)).toEqual(['Drill', 'Sans famille', 'Tour du monde'])
    expect(p.axes.flatMap((a) => a.techniques.map((t) => t.id))).not.toContain('d')
  })
  it('techniques d’une famille triées par note décroissante puis par nom', () => {
    expect(p.axes.find((a) => a.family === 'Soumissions')!.techniques.map((t) => t.name)).toEqual(['Kimura', 'Triangle'])
  })
})
