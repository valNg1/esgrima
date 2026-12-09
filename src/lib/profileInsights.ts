import type { TechniqueAssessment } from '../types'
import type { SessionReport } from './sessionReport'
import { latestSessionReports } from './expertBadges'

/* Dimension retenue : l'efficacité, la note « Noter mes techniques » du PO (FCT-07). */
type Known = { id: string; name: string; category?: string | null }

export function strengthsFromAssessments<T extends Known>(assessments: TechniqueAssessment[], techniques: T[]) {
  const scores = new Map(assessments.map((a) => [a.technique_id, a.efficacy]))
  return techniques.flatMap((technique) => {
    const efficacy = scores.get(technique.id)
    return efficacy != null && efficacy >= 4 ? [{ ...technique, efficacy }] : []
  }).sort((a, b) => b.efficacy - a.efficacy || a.name.localeCompare(b.name, 'fr'))
}

function confirmedAttempts(reports: SessionReport[]) {
  const attempts = new Map<string, number>()
  for (const report of latestSessionReports(reports)) {
    const facts = new Map(report.events.map((event) => [event.id, event]))
    for (const event of facts.values()) {
      if (event.outcome === 'received' || event.attempts == null) continue
      attempts.set(event.technique_id, (attempts.get(event.technique_id) ?? 0) + event.attempts)
    }
  }
  return attempts
}

export const MIN_ATTEMPTS_TO_STRENGTHEN = 4

export function reinforcementOverview<T extends Known>(reports: SessionReport[], assessments: TechniqueAssessment[], techniques: T[]) {
  const attempts = confirmedAttempts(reports)
  const scores = new Map(assessments.map((a) => [a.technique_id, a.efficacy]))
  const rated = techniques.flatMap((technique) => {
    const efficacy = scores.get(technique.id)
    return efficacy != null && efficacy >= 1 && efficacy <= 3 ? [{ ...technique, efficacy, count: attempts.get(technique.id) ?? 0 }] : []
  }).sort((a, b) => a.efficacy - b.efficacy || a.name.localeCompare(b.name, 'fr'))
  return {
    items: rated.filter((t) => t.count >= MIN_ATTEMPTS_TO_STRENGTHEN).slice(0, 3),
    waiting: rated.filter((t) => t.count < MIN_ATTEMPTS_TO_STRENGTHEN),
  }
}

export function combatStyle(strengths: { category?: string | null }[]) {
  const counts = new Map<string, number>()
  for (const t of strengths) if (t.category) counts.set(t.category, (counts.get(t.category) ?? 0) + 1)
  return [...counts].map(([family, count]) => ({ family, count }))
    .sort((a, b) => b.count - a.count || a.family.localeCompare(b.family, 'fr')).slice(0, 3)
}

const fr = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })

export function progressTile(status: { next?: { name: string }; remainingHours: number; remainingStripes: number }) {
  if (!status.next) return { value: 'Max', detail: '', label: 'Statut atteint' }
  return { value: `${fr(Math.ceil(status.remainingHours))} h`,
    detail: `${status.remainingStripes} stripe${status.remainingStripes > 1 ? 's' : ''}`, label: `Vers ${status.next.name}` }
}
