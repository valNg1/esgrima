// Heures PERSONNELLES de pratique : uniquement les séances saisies ou confirmées par le pratiquant
// (esg_sessions.duration_min). Les heures collectives du club (esg_weekly_volume) ne sont jamais
// attribuées à un élève. Une semaine sans séance renseignée est « non renseignée », jamais « 0 h ».
import type { TrainingSession } from '../types'
import { addDays } from './dates'
import { weekKey } from './journal'
import { defaultSeasonDates } from './season'
import { isoWeek } from './weeklyActivity'
import { INTENSITY_LEVELS, PERSONA_CONFIG, levelFor, type PersonaLevel } from './personas'

export interface PersonalWeek {
  weekStart: string
  label: string
  hours: number | null
  sessions: number
}

const round1 = (n: number) => Math.round(n * 10) / 10

export function personalWeeks(i: { sessions: TrainingSession[]; me: string; today: string; seasonStart?: string }): PersonalWeek[] {
  const start = weekKey(i.seasonStart ?? defaultSeasonDates(i.today).start_date)
  const current = weekKey(i.today)
  const minutes = new Map<string, number>()
  const counts = new Map<string, number>()
  for (const s of i.sessions) {
    if (s.owner_id !== i.me || s.session_date > i.today) continue
    const w = weekKey(s.session_date)
    counts.set(w, (counts.get(w) ?? 0) + 1)
    if (s.duration_min != null) minutes.set(w, (minutes.get(w) ?? 0) + s.duration_min)
  }
  const out: PersonalWeek[] = []
  for (let w = current; w >= start; w = addDays(w, -7)) {
    out.push({ weekStart: w, label: `S${isoWeek(w)}`, hours: minutes.has(w) ? round1(minutes.get(w)! / 60) : null, sessions: counts.get(w) ?? 0 })
  }
  return out
}

export type IntensityStatus = 'ok' | 'insuffisant' | 'non_renseigne'

export interface IntensitySummary {
  weeks: PersonalWeek[]
  week: { hours: number | null; level: PersonaLevel | null }
  average: { hours: number | null; weeks: number }
  season: { hours: number; weeks: number }
  persona: PersonaLevel | null
  best: PersonaLevel | null
  status: IntensityStatus
}

export function intensitySummary(i: { sessions: TrainingSession[]; me: string; today: string; seasonStart?: string }): IntensitySummary {
  const weeks = personalWeeks(i)
  const filled = weeks.filter((w) => w.hours != null)
  const window = weeks.slice(0, PERSONA_CONFIG.averageWindowWeeks).filter((w) => w.hours != null)
  const avg = window.length >= PERSONA_CONFIG.minWeeksForAverage ? round1(window.reduce((a, w) => a + w.hours!, 0) / window.length) : null
  const weekHours = weeks[0]?.hours ?? null
  const bestHours = filled.length ? Math.max(...filled.map((w) => w.hours!)) : null
  return {
    weeks,
    week: { hours: weekHours, level: weekHours != null ? levelFor(INTENSITY_LEVELS, weekHours).level : null },
    average: { hours: avg, weeks: window.length },
    season: { hours: round1(filled.reduce((a, w) => a + w.hours!, 0)), weeks: filled.length },
    persona: avg != null ? levelFor(INTENSITY_LEVELS, avg).level : null,
    best: bestHours != null ? levelFor(INTENSITY_LEVELS, bestHours).level : null,
    status: avg != null ? 'ok' : filled.length ? 'insuffisant' : 'non_renseigne',
  }
}

export function formatHours(h: number): string {
  return `${h.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} h`
}
