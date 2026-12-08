import type { ReportEvent } from './sessionReport'

export type OppositionGroup = 'overall' | 'lower' | 'equal' | 'higher' | 'unknown'

export function oppositionStats(events: ReportEvent[], techniqueId?: string) {
  function empty() { return { attempts: 0, successes: 0, counted: 0, incomplete: 0 } }
  const groups = { overall: empty(), lower: empty(), equal: empty(), higher: empty(), unknown: empty() }
  for (const event of events) {
    if ((techniqueId && event.technique_id !== techniqueId) || event.context !== 'opposition' || event.outcome === 'received') continue
    for (const bucket of [groups.overall, groups[event.relative_grade ?? 'unknown']]) {
      if (event.attempts === null || event.successes === null) {
        bucket.incomplete++
      } else {
        bucket.attempts += event.attempts
        bucket.successes += event.successes
        bucket.counted++
      }
    }
  }
  return groups
}
