/* ESG-0072 (Fighter Journey FJ-B) — Profil d'entraînement : moyenne hebdomadaire des 4 dernières semaines complètes
   (lundi → dimanche, semaine en cours exclue). Seuils PO : < 2 h occasionnel ; 2 à < 4 h régulier ; 4 à < 6 h engagé ;
   6 à < 10 h intensif ; ≥ 10 h très intensif. Une semaine antérieure à la première séance n'a pas de données ;
   une semaine couverte sans séance compte 0 h réelle. */
import type { TrainingSession } from '../types'
import { addDays } from './dates'
import { weekKey } from './journal'

export type ProfileLabel = 'occasionnel' | 'régulier' | 'engagé' | 'intensif' | 'très intensif'
export const PROFILE_STEPS: { label: ProfileLabel; from: number }[] = [
  { label: 'occasionnel', from: 0 }, { label: 'régulier', from: 2 }, { label: 'engagé', from: 4 }, { label: 'intensif', from: 6 }, { label: 'très intensif', from: 10 },
]
export const profileLabel = (hours: number): ProfileLabel => [...PROFILE_STEPS].reverse().find((s) => hours >= s.from)!.label
export const nextStep = (hours: number) => PROFILE_STEPS.find((s) => s.from > hours) ?? null

export interface ProfileWeek { weekStart: string; hours: number; sessions: number; state: 'data' | 'zero' | 'missing' }

export function trainingProfile(i: { sessions: TrainingSession[]; me: string; today: string }) {
  const mine = i.sessions.filter((s) => s.owner_id === i.me && s.session_date <= i.today)
  const first = mine.map((s) => s.session_date).sort()[0]
  const firstWeek = first ? weekKey(first) : null
  const week = (weekStart: string): ProfileWeek => {
    const end = addDays(weekStart, 6)
    const ss = mine.filter((s) => s.session_date >= weekStart && s.session_date <= end)
    const hours = ss.reduce((n, s) => n + Math.max(0, s.duration_min ?? 0), 0) / 60
    const state = !firstWeek || weekStart < firstWeek ? 'missing' : hours > 0 ? 'data' : 'zero'
    return { weekStart, hours, sessions: ss.length, state }
  }
  const currentStart = weekKey(i.today)
  const weeks = Array.from({ length: 8 }, (_, k) => week(addDays(currentStart, -7 * (k + 1))))
  const avg = (ws: ProfileWeek[]) => {
    const known = ws.filter((w) => w.state !== 'missing')
    return known.length ? { value: known.reduce((n, w) => n + w.hours, 0) / known.length, count: known.length } : null
  }
  const recent = avg(weeks.slice(0, 4))
  const before = weeks.slice(4, 8).some((w) => w.state === 'missing') ? null : avg(weeks.slice(4, 8))
  const average = recent?.value ?? null
  const trend = average != null && before
    ? { previous: before.value, delta: average - before.value, direction: average > before.value ? 'hausse' as const : average < before.value ? 'baisse' as const : 'stable' as const }
    : null
  return { average, weeksCounted: recent?.count ?? 0, label: average == null ? null : profileLabel(average), next: average == null ? null : nextStep(average),
    trend, weeks, current: week(currentStart) }
}
export type TrainingProfile = ReturnType<typeof trainingProfile>
