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

/* Arbitrage UAT PO du 12/12/2026 (ESG-0102 v5) : cible pédagogique ESGRIMA, commune à toutes les ceintures, non officielle. */
export const RADAR_TARGET: Record<MainFamily, number> = {
  'Combat debout': 3, Gardes: 4, 'Passages de garde': 4, Renversements: 3.5,
  'Contrôles et immobilisations': 4, 'Prises du dos': 3, 'Évasions et défenses': 4.5, Soumissions: 3,
}

export type Coverage = Record<MainFamily, { covered: number; total: number }>
export interface TrainingPriority { family: MainFamily; kind: 'ecart' | 'evaluer' | 'couverture'; value: number | null; target: number; gap: number | null; covered: number; total: number }

const ratio = (c: { covered: number; total: number }) => (c.total ? c.covered / c.total : 1)
const EPS = 1e-9

/** Priorités d'entraînement : écart à la cible (plus grand d'abord ; à écart égal, la famille la moins couverte),
    puis familles sans note (« à évaluer », jamais zéro), puis familles à la cible dont moins de la moitié du référentiel est couvert. */
export function trainingPriorities(axes: RadarAxis[], coverage: Coverage): TrainingPriority[] {
  const rows = axes.map((a) => {
    const c = coverage[a.family] ?? { covered: 0, total: 0 }, target = RADAR_TARGET[a.family]
    const gap = a.value == null ? null : target - a.value
    const kind = a.value == null ? 'evaluer' as const : gap! > EPS ? 'ecart' as const : ratio(c) < 0.5 ? 'couverture' as const : null
    return { family: a.family, kind, value: a.value, target, gap, covered: c.covered, total: c.total }
  }).filter((p): p is TrainingPriority => p.kind != null)
  const rank = { ecart: 0, evaluer: 1, couverture: 2 }
  return rows.sort((x, y) => rank[x.kind] - rank[y.kind]
    || (x.kind === 'ecart' && Math.abs(y.gap! - x.gap!) > EPS ? y.gap! - x.gap! : 0)
    || ratio(x) - ratio(y))
}
