import type { SessionReport } from './sessionReport'

export const EXPERT_SUCCESSES = 10
export const BADGES_PER_STRIPE = 5

export function expertProgress(reports: SessionReport[]) {
  const latest = new Map<string, SessionReport>()
  for (const report of reports) {
    if ((latest.get(report.session_id)?.revision ?? 0) <= report.revision) latest.set(report.session_id, report)
  }
  const successes = new Map<string, number>()
  for (const report of latest.values()) {
    const facts = new Map(report.events.map((event) => [event.id, event]))
    for (const event of facts.values()) {
      if (event.context !== 'opposition' || event.outcome !== 'success' ||
          (event.relative_grade !== 'equal' && event.relative_grade !== 'higher') ||
          !event.successes || !Number.isInteger(event.successes)) continue
      successes.set(event.technique_id, (successes.get(event.technique_id) ?? 0) + event.successes)
    }
  }
  const badgeIds = [...successes].filter(([, count]) => count >= EXPERT_SUCCESSES).map(([id]) => id)
  return { successes, badgeIds, stripes: Math.floor(badgeIds.length / BADGES_PER_STRIPE), towardStripe: badgeIds.length % BADGES_PER_STRIPE }
}

export function nextExpertGoals(successes: ReadonlyMap<string, number>, techniques: { id: string; name: string }[]) {
  return techniques.flatMap((technique) => {
    const count = successes.get(technique.id) ?? 0
    return count > 0 && count < EXPERT_SUCCESSES
      ? [{ ...technique, count, remaining: EXPERT_SUCCESSES - count }]
      : []
  }).sort((a, b) => a.remaining - b.remaining || a.name.localeCompare(b.name, 'fr')).slice(0, 3)
}
