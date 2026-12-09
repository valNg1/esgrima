import type { SessionReport } from './sessionReport'

export const EXPERT_SUCCESSES = 10
export const BADGES_PER_STRIPE = 5

export function latestSessionReports(reports: SessionReport[]) {
  const latest = new Map<string, SessionReport>()
  for (const report of reports) {
    if ((latest.get(report.session_id)?.revision ?? 0) <= report.revision) latest.set(report.session_id, report)
  }
  return [...latest.values()]
}

export function expertProgress(reports: SessionReport[]) {
  const successes = new Map<string, number>()
  const qualifyingSessions = new Map<string, Set<string>>()
  for (const report of latestSessionReports(reports)) {
    const facts = new Map(report.events.map((event) => [event.id, event]))
    for (const event of facts.values()) {
      if (event.context !== 'opposition' || event.outcome !== 'success' ||
          (event.relative_grade !== 'equal' && event.relative_grade !== 'higher') ||
          !event.successes || !Number.isInteger(event.successes)) continue
      successes.set(event.technique_id, (successes.get(event.technique_id) ?? 0) + event.successes)
      const sessions = qualifyingSessions.get(event.technique_id) ?? new Set<string>()
      sessions.add(report.session_id)
      qualifyingSessions.set(event.technique_id, sessions)
    }
  }
  const badgeIds = [...successes].filter(([, count]) => count >= EXPERT_SUCCESSES).map(([id]) => id)
  const best = Math.max(0, ...badgeIds.map(id => successes.get(id) ?? 0))
  const signatureIds = badgeIds.filter(id => successes.get(id) === best)
  const consolidatedIds = [...qualifyingSessions].filter(([, sessions]) => sessions.size >= 3).map(([id]) => id)
  return { successes, badgeIds, signatureIds, consolidatedIds, stripes: Math.floor(badgeIds.length / BADGES_PER_STRIPE), towardStripe: badgeIds.length % BADGES_PER_STRIPE }
}

export function nextExpertGoals(successes: ReadonlyMap<string, number>, techniques: { id: string; name: string }[]) {
  return techniques.flatMap((technique) => {
    const count = successes.get(technique.id) ?? 0
    return count > 0 && count < EXPERT_SUCCESSES
      ? [{ ...technique, count, remaining: EXPERT_SUCCESSES - count }]
      : []
  }).sort((a, b) => a.remaining - b.remaining || a.name.localeCompare(b.name, 'fr')).slice(0, 3)
}
