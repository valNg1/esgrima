import type { TrainingSession } from '../types'
import { addDays, daysBetween } from './dates'

export function weekKey(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7
  return addDays(iso, -dow)
}

export interface JournalStats {
  total: number
  minutes: number
  last30: number
  avgIntensity: number | null
  lastSessionDate: string | null
  streakWeeks: number
  weekly: { week: string; count: number; minutes: number }[]
  topTechniques: { id: string; count: number }[]
}

export function journalStats(sessions: TrainingSession[], today: string): JournalStats {
  const past = sessions.filter((s) => s.session_date <= today)
  const intens = past.map((s) => s.intensity).filter((n): n is number => n != null)
  const weeks = new Set(past.map((s) => weekKey(s.session_date)))
  let streak = 0
  let w = weekKey(today)
  if (!weeks.has(w)) w = addDays(w, -7)
  while (weeks.has(w)) {
    streak++
    w = addDays(w, -7)
  }
  const thisWeek = weekKey(today)
  const weekly = Array.from({ length: 8 }, (_, i) => {
    const wk = addDays(thisWeek, -7 * (7 - i))
    const inWeek = past.filter((s) => weekKey(s.session_date) === wk)
    return { week: wk, count: inWeek.length, minutes: inWeek.reduce((a, s) => a + (s.duration_min ?? 0), 0) }
  })
  const tc = new Map<string, number>()
  for (const s of past) for (const id of s.technique_ids) tc.set(id, (tc.get(id) ?? 0) + 1)
  return {
    total: past.length,
    minutes: past.reduce((a, s) => a + (s.duration_min ?? 0), 0),
    last30: past.filter((s) => daysBetween(s.session_date, today) < 30).length,
    avgIntensity: intens.length ? Math.round((intens.reduce((a, b) => a + b, 0) / intens.length) * 10) / 10 : null,
    lastSessionDate: past.map((s) => s.session_date).sort().at(-1) ?? null,
    streakWeeks: streak,
    weekly,
    topTechniques: [...tc].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count).slice(0, 5),
  }
}
