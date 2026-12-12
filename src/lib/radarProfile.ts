/* Correction UX PO du 12/12/2026 — radar à 8 axes du profil de combattant (ESG-0102 v4).
   Axe d'une famille = moyenne, sur 5, des scores (efficacité + facilité + préférence) / 3 des techniques personnelles évaluées
   de cette famille (scoring PO). Une famille sans technique entièrement notée vaut null (« non évaluée »), jamais zéro. */
import type { TechniqueAssessment } from '../types'
import { MAIN_FAMILIES, type MainFamily } from './families'
import { matrixScore } from './matrix'

export interface RadarAxis { family: MainFamily; value: number | null; evaluated: number; total: number }

export function radarAxes(i: { techniques: { id: string; name: string; category?: string | null }[]; assessments: TechniqueAssessment[] }): RadarAxis[] {
  const byId = new Map(i.assessments.map((x) => [x.technique_id, x]))
  return MAIN_FAMILIES.map((family) => {
    const list = i.techniques.filter((t) => t.category === family)
    const scores = list.flatMap((t) => { const s = matrixScore(byId.get(t.id)); return s == null ? [] : [s] })
    return { family, value: scores.length ? scores.reduce((sum, s) => sum + s, 0) / scores.length : null, evaluated: scores.length, total: list.length }
  })
}
