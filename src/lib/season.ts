import type { Season, SeasonEvent } from '../types'
import { daysBetween } from './dates'

export function currentSeason(seasons: Season[], today: string): Season | null {
  return seasons.find((s) => s.start_date <= today && today <= s.end_date) ?? null
}

export function seasonProgress(s: Season, today: string): number {
  const total = daysBetween(s.start_date, s.end_date)
  if (total <= 0) return 100
  const pct = Math.round((daysBetween(s.start_date, today) / total) * 100)
  return Math.min(100, Math.max(0, pct))
}

export function upcomingEvents(events: SeasonEvent[], today: string, limit = 5): SeasonEvent[] {
  return events
    .filter((e) => e.event_date >= today && e.status !== 'annule')
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .slice(0, limit)
}

export function defaultSeasonDates(today: string) {
  const [y, m] = today.split('-').map(Number)
  const start = m >= 9 ? y : y - 1
  return { label: `Saison ${start}-${start + 1}`, start_date: `${start}-09-01`, end_date: `${start + 1}-07-31` }
}
