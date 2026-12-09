import type { TechniqueAssessment } from '../types'
import type { SessionReport } from './sessionReport'
import { latestSessionReports } from './expertBadges'

export function techniquesToStrengthen(
  reports: SessionReport[],
  assessments: TechniqueAssessment[],
  techniques: { id: string; name: string }[],
) {
  const attempts = new Map<string, number>()
  for (const report of latestSessionReports(reports)) {
    const facts = new Map(report.events.map((event) => [event.id, event]))
    for (const event of facts.values()) {
      if (event.outcome === 'received' || event.attempts == null) continue
      attempts.set(event.technique_id, (attempts.get(event.technique_id) ?? 0) + event.attempts)
    }
  }
  const scores = new Map(assessments.map((assessment) => [assessment.technique_id, assessment.efficacy]))
  return techniques.flatMap((technique) => {
    const efficacy = scores.get(technique.id)
    const count = attempts.get(technique.id) ?? 0
    return efficacy != null && efficacy >= 1 && efficacy <= 3 && count >= 4 ? [{ ...technique, efficacy, count }] : []
  }).sort((a,b) => a.efficacy - b.efficacy || a.name.localeCompare(b.name, 'fr')).slice(0, 3)
}
