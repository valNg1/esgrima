import type { TechniqueAssessment } from '../types'
import { EFFICACY_LABELS } from './ratings'

/* Arbitrage DT/PO du 09/12/2026 : l'Arsenal est la source unique des évaluations. Jalons de Facilité et d'Expérience
   proposés à partir du retour PO FCT-08 du 09/12 (« facilité, efficacité, expérience : au moins 5 fois ») : à valider. */
export const AXES = [
  { key: 'ease', label: 'Facilité', levels: ['Très difficile à placer', 'Difficile à placer', 'Moyennement facile', 'Facile à placer', 'Très facile à placer'] },
  { key: 'efficacy', label: 'Efficacité', levels: [...EFFICACY_LABELS] },
  { key: 'experience', label: 'Expérience', levels: ['Jamais tentée en combat', 'Tentée sans réussite', 'Réussie 1 ou 2 fois contre grade équivalent ou supérieur',
    'Réussie 3 ou 4 fois contre grade équivalent ou supérieur', 'Réussie au moins 5 fois contre grade équivalent ou supérieur'] },
] as const

export type AxisKey = (typeof AXES)[number]['key']
export type EvaluationStatus = 'badge' | 'reinforce' | 'incomplete' | 'unrated'
export const BADGE_MIN = 4
export const BADGES_PER_STRIPE = 5

const scoreOf = (a: TechniqueAssessment | undefined, key: AxisKey) => (a?.[key] ?? null) as number | null

export function evaluationStatus(a: TechniqueAssessment | undefined): EvaluationStatus {
  const scores = AXES.map((axis) => scoreOf(a, axis.key))
  if (scores.some((n) => n != null && n < BADGE_MIN)) return 'reinforce'
  if (scores.every((n) => n != null)) return 'badge'
  return scores.some((n) => n != null) ? 'incomplete' : 'unrated'
}

type Known = { id: string; name: string; category?: string | null }

export function arsenalProgress<T extends Known>(assessments: TechniqueAssessment[], techniques: T[]) {
  const byTechnique = new Map(assessments.map((a) => [a.technique_id, a]))
  const rows = techniques.map((technique) => {
    const a = byTechnique.get(technique.id)
    const ease = scoreOf(a, 'ease'), efficacy = scoreOf(a, 'efficacy'), experience = scoreOf(a, 'experience')
    return {
      ...technique, ease, efficacy, experience, status: evaluationStatus(a),
      total: (ease ?? 0) + (efficacy ?? 0) + (experience ?? 0),
      weak: AXES.filter((axis) => { const n = scoreOf(a, axis.key); return n != null && n < BADGE_MIN }).map((axis) => axis.label as string),
      missing: AXES.filter((axis) => scoreOf(a, axis.key) == null).map((axis) => axis.label as string),
    }
  })
  const byName = (x: { name: string }, y: { name: string }) => x.name.localeCompare(y.name, 'fr')
  const badges = rows.filter((r) => r.status === 'badge').sort((x, y) => y.total - x.total || byName(x, y))
  const reinforce = rows.filter((r) => r.status === 'reinforce')
    .sort((x, y) => Math.min(...[x.ease, x.efficacy, x.experience].map((n) => n ?? 6)) - Math.min(...[y.ease, y.efficacy, y.experience].map((n) => n ?? 6)) || byName(x, y))
  const incomplete = rows.filter((r) => r.status === 'incomplete').sort((x, y) => x.missing.length - y.missing.length || byName(x, y))
  return {
    rows, badges, reinforce, incomplete, nextGoals: incomplete.slice(0, 3),
    badgeIds: badges.map((b) => b.id), stripes: Math.floor(badges.length / BADGES_PER_STRIPE), towardStripe: badges.length % BADGES_PER_STRIPE,
  }
}

function families(list: { category?: string | null }[]) {
  const counts = new Map<string, number>()
  for (const t of list) if (t.category) counts.set(t.category, (counts.get(t.category) ?? 0) + 1)
  return [...counts].map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family, 'fr')).slice(0, 3)
}

export function styleSummary(progress: { badges: { category?: string | null }[]; reinforce: { category?: string | null }[] }) {
  return { strong: families(progress.badges), weak: families(progress.reinforce) }
}
