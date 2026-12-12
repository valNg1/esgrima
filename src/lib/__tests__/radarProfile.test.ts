// Correction UX PO du 12/12/2026 — radar à 8 axes du profil : moyenne des 3 critères sur les évaluations réelles.
import { describe, expect, it } from 'vitest'
import { radarAxes } from '../radarProfile'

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
