export interface ReportEvent {
  id: string
  technique_id: string
  context: 'opposition' | 'drill'
  outcome: 'success' | 'failure' | 'received'
  relative_grade: 'lower' | 'equal' | 'higher' | null
  attempts: number | null
  successes: number | null
}

export const REPORT_CONTEXTS = { opposition: 'Opposition', drill: 'Drill' } as const
export const REPORT_OUTCOMES = { success: 'Réussi', failure: 'Échoué', received: 'Subi' } as const
export const REPORT_GRADES = { lower: 'Inférieur', equal: 'Équivalent', higher: 'Supérieur' } as const

export interface ReportDashboard {
  title: string
  overview: string
  mastery: number
  highlights: string[]
  techniques: string[]
  priorities: string[]
  takeaway: string
}

export interface SessionReport {
  session_id: string
  original_body: string
  body: string
  events: ReportEvent[]
  revision: number
  dashboard?: ReportDashboard | null
}

export function reportTotals(events: ReportEvent[]) {
  const opposition = events.filter((event) =>
    event.context === 'opposition' && event.outcome !== 'received' && event.successes != null
  )
  return {
    events: events.length,
    oppositionSuccesses: opposition.reduce((total, event) => total + (event.successes ?? 0), 0),
    hasOppositionSuccessCount: opposition.length > 0,
  }
}
