// Revue PO 07/12/2026 — « Mon rythme d'entraînement » : la semaine en cours et, pour référence personnelle,
// la moyenne hebdomadaire des semaines complètes précédentes (4 au plus). Aucun objectif, aucune comparaison
// présentée comme une baisse : la semaine en cours est partielle par nature.
import type { Experience, Technique, TrainingSession } from '../types'
import { addDays, daysBetween } from './dates'
import { weekKey } from './journal'
import { technicalEvents } from './fighterXp'

export interface WeekFigures { minutes: number; sessions: number; acquired: number; consolidations: number }
export interface TrainingRhythm {
  current: WeekFigures & { weekStart: string; daysElapsed: number }
  /** null : pas encore de référence (aucune semaine complète depuis le début de la pratique). */
  reference: (WeekFigures & { weeks: number; from: string; to: string }) | null
}

export const RHYTHM_WINDOW_WEEKS = 4

export function trainingRhythm(i: { sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string }): TrainingRhythm {
  const mySessions = i.sessions.filter((s) => s.owner_id === i.me && s.session_date <= i.today)
  const events = technicalEvents(i)
  const figures = (from: string, to: string): WeekFigures => {
    const inRange = (d: string) => d >= from && d <= to
    const ss = mySessions.filter((s) => inRange(s.session_date))
    return {
      minutes: ss.reduce((n, s) => n + Math.max(0, s.duration_min ?? 0), 0),
      sessions: ss.length,
      acquired: events.acquisitions.filter((e) => inRange(e.date)).length,
      consolidations: events.consolidations.filter((e) => inRange(e.date)).length,
    }
  }
  const weekStart = weekKey(i.today)
  const current = { ...figures(weekStart, i.today), weekStart, daysElapsed: daysBetween(weekStart, i.today) + 1 }

  const starts = [...mySessions.map((s) => s.session_date), ...i.experiences.filter((e) => e.owner_id === i.me && e.experienced_on <= i.today).map((e) => e.experienced_on)]
  if (!starts.length) return { current, reference: null }
  const firstWeek = weekKey(starts.sort()[0])
  const weeks: string[] = []
  for (let k = 1; k <= RHYTHM_WINDOW_WEEKS; k++) {
    const w = addDays(weekStart, -7 * k)
    if (w < firstWeek) break
    weeks.push(w)
  }
  if (!weeks.length) return { current, reference: null }
  const from = weeks[weeks.length - 1]
  const to = addDays(weekStart, -1)
  const total = figures(from, to)
  const n = weeks.length
  return { current, reference: { weeks: n, from, to, minutes: total.minutes / n, sessions: total.sessions / n, acquired: total.acquired / n, consolidations: total.consolidations / n } }
}

/** 150 → « 2 h 30 », 45 → « 45 min ». */
export function formatMinutes(min: number): string {
  const total = Math.round(min)
  const h = Math.floor(total / 60)
  const m = total % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}
