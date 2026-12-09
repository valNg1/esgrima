import type { SessionReport } from './sessionReport'

/* Depuis l'arbitrage DT/PO du 09/12, badges et stripes viennent de l'Arsenal (lib/evaluation).
   Ce module ne sert plus qu'à lire les comptes rendus : dernière révision par séance et consolidation (FCT-16). */
export function latestSessionReports(reports: SessionReport[]) {
  const latest = new Map<string, SessionReport>()
  for (const report of reports) {
    if ((latest.get(report.session_id)?.revision ?? 0) <= report.revision) latest.set(report.session_id, report)
  }
  return [...latest.values()]
}

/** Techniques réussies en opposition contre grade équivalent ou supérieur sur au moins trois séances distinctes. */
export function consolidatedTechniqueIds(reports: SessionReport[]) {
  const sessions = new Map<string, Set<string>>()
  for (const report of latestSessionReports(reports)) {
    for (const event of new Map(report.events.map((e) => [e.id, e])).values()) {
      if (event.context !== 'opposition' || event.outcome !== 'success' || (event.relative_grade !== 'equal' && event.relative_grade !== 'higher') || !event.successes) continue
      sessions.set(event.technique_id, (sessions.get(event.technique_id) ?? new Set<string>()).add(report.session_id))
    }
  }
  return [...sessions].filter(([, s]) => s.size >= 3).map(([id]) => id)
}
