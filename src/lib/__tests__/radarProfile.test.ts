// Correction UX PO du 12/12/2026 — radar à 8 axes du profil : moyenne des 3 critères sur les évaluations réelles.
import { describe, expect, it } from 'vitest'
import { RADAR_TARGET, radarAxes, trainingPriorities } from '../radarProfile'

const t = (id: string, category: string | null) => ({ id, name: id, category })
const a = (technique_id: string, efficacy: number | null, ease: number | null, preference: number | null) => ({ user_id: 'u1', technique_id, efficacy, ease, preference, experience: 1, difficulty: null, updated_at: '' })

describe('radarAxes', () => {
  const techniques = [t('k', 'Soumissions'), t('o', 'Soumissions'), t('g', 'Gardes'), t('p', 'Passages de garde'), t('x', 'Drills')]
  const axes = radarAxes({ techniques, assessments: [a('k', 5, 4, 5), a('o', 3, 3, 2), a('g', 4, null, 5), a('x', 5, 5, 5)] as never })
  it('huit axes dans l’ordre Debout → Soumissions', () => {
    expect(axes.map((x) => x.family)).toEqual(['Combat debout', 'Gardes', 'Passages de garde', 'Renversements', 'Contrôles et immobilisations', 'Prises du dos', 'Évasions et défenses', 'Soumissions'])
  })
  it('axe = moyenne (sur 5) des scores efficacité + facilité + préférence des techniques évaluées de la famille, sans arrondi', () => {
    expect(axes.find((x) => x.family === 'Soumissions')).toMatchObject({ value: ((14 / 3) + (8 / 3)) / 2, evaluated: 2, total: 2 })
  })
  it('absence d’évaluation ou note incomplète : null (non évaluée), jamais zéro ; l’expérience n’intervient pas', () => {
    expect(axes.find((x) => x.family === 'Gardes')).toMatchObject({ value: null, evaluated: 0, total: 1 })
    expect(axes.find((x) => x.family === 'Passages de garde')).toMatchObject({ value: null, evaluated: 0, total: 1 })
    expect(axes.find((x) => x.family === 'Combat debout')).toMatchObject({ value: null, evaluated: 0, total: 0 })
  })
})

describe('arbitrage UAT PO du 12/12 — cible pédagogique ESGRIMA et priorités', () => {
  it('cible commune à toutes les ceintures, non officielle', () => {
    expect(RADAR_TARGET).toEqual({ 'Combat debout': 3, Gardes: 4, 'Passages de garde': 4, Renversements: 3.5, 'Contrôles et immobilisations': 4, 'Prises du dos': 3, 'Évasions et défenses': 4.5, Soumissions: 3 })
  })
  const ax = (family: string, value: number | null, evaluated = 1) => ({ family, value, evaluated, total: evaluated }) as never
  const axes = [ax('Combat debout', 3.7), ax('Gardes', 3.7), ax('Passages de garde', 3.8), ax('Renversements', 3.3), ax('Contrôles et immobilisations', 4.2), ax('Prises du dos', null, 0), ax('Évasions et défenses', 3.5), ax('Soumissions', 3.9)]
  const coverage = { 'Combat debout': { covered: 1, total: 10 }, Gardes: { covered: 2, total: 4 }, 'Passages de garde': { covered: 3, total: 4 }, Renversements: { covered: 1, total: 2 },
    'Contrôles et immobilisations': { covered: 4, total: 4 }, 'Prises du dos': { covered: 0, total: 3 }, 'Évasions et défenses': { covered: 2, total: 8 }, Soumissions: { covered: 6, total: 6 } }
  const list = trainingPriorities(axes, coverage as never)
  it('écarts positifs d’abord, du plus grand au plus petit (sans arrondi)', () => {
    expect(list.filter((p) => p.kind === 'ecart').map((p) => [p.family, +p.gap!.toFixed(2)])).toEqual([['Évasions et défenses', 1], ['Gardes', 0.3], ['Renversements', 0.2], ['Passages de garde', 0.2]])
  })
  it('à écart égal, la famille la moins couverte passe devant', () => {
    expect(list.findIndex((p) => p.family === 'Renversements')).toBeLessThan(list.findIndex((p) => p.family === 'Passages de garde'))
  })
  it('famille sans note : « à évaluer », jamais traitée comme zéro', () => {
    expect(list.find((p) => p.family === 'Prises du dos')).toMatchObject({ kind: 'evaluer', gap: null, value: null })
  })
  it('cible atteinte mais couverture < 50 % : « à élargir » ; cible atteinte et bien couverte : absente', () => {
    expect(list.find((p) => p.family === 'Combat debout')).toMatchObject({ kind: 'couverture' })
    expect(list.some((p) => p.family === 'Soumissions' || p.family === 'Contrôles et immobilisations')).toBe(false)
  })
  it('ordre global : écarts, puis à évaluer, puis à élargir', () => {
    expect(list.map((p) => p.kind)).toEqual(['ecart', 'ecart', 'ecart', 'ecart', 'evaluer', 'couverture'])
  })
})
