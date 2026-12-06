// CONQUISTAS — distinctions calculées sur les données réelles du membre (Journal + expériences).
// Recalculées à chaque affichage : acquises tant que les données sources le justifient.
import type { Experience, Technique, TrainingSession } from '../types'
import { A_VOLTA_GAP_DAYS, CONQUISTAS, type ConquistaDef } from './fighterConfig'
import { addDays, daysBetween } from './dates'
import { weekKey } from './journal'
import { mySessions, practiceDays } from './practiceDates'

export type ConquistaState = 'locked' | 'progress' | 'unlocked'

export interface Conquista extends ConquistaDef {
  value: number
  remaining: number
  progress: number
  state: ConquistaState
  unlockedOn: string | null
  /** Technique la plus pratiquée (Especialista). */
  focus?: string
}

const round1 = (n: number) => Math.round(n * 10) / 10

function streaks(sessions: TrainingSession[], today: string, restWeeks: string[]) {
  const rest = new Set(restWeeks)
  const firstDayOfWeek = new Map<string, string>()
  for (const s of sessions) { const w = weekKey(s.session_date); if (!firstDayOfWeek.has(w)) firstDayOfWeek.set(w, s.session_date) }
  if (!firstDayOfWeek.size) return { current: 0, unlockedOn: null as string | null }
  const first = [...firstDayOfWeek.keys()].sort()[0]
  const current = weekKey(today)
  let run = 0
  let unlockedOn: string | null = null
  for (let w = first; w <= current; w = addDays(w, 7)) {
    if (firstDayOfWeek.has(w)) {
      run++
      if (run === 4 && !unlockedOn) unlockedOn = firstDayOfWeek.get(w)!
    } else if (rest.has(w) || w === current) {
      continue
    } else run = 0
  }
  return { current: run, unlockedOn }
}

export function computeConquistas(i: { sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string; restWeeks: string[] }): Conquista[] {
  const sessions = mySessions(i.sessions, i.me, i.today)
  const days = practiceDays(i)

  let minutes = 0
  let cemOn: string | null = null
  for (const s of sessions) { minutes += Math.max(0, s.duration_min ?? 0); if (!cemOn && minutes >= 100 * 60) cemOn = s.session_date }

  const firsts = [...days.values()].map((d) => d[0]).sort()
  let focus: string | undefined
  let focusCount = 0
  let especialistaOn: string | null = null
  for (const [id, d] of days) {
    if (d.length > focusCount || (d.length === focusCount && focus && id < focus)) { focus = id; focusCount = d.length }
    if (d.length >= 10 && (!especialistaOn || d[9] < especialistaOn)) especialistaOn = d[9]
  }

  let voltaOn: string | null = null
  for (let k = 1; k < sessions.length && !voltaOn; k++) {
    if (daysBetween(sessions[k - 1].session_date, sessions[k].session_date) - 1 >= A_VOLTA_GAP_DAYS) voltaOn = sessions[k].session_date
  }

  const casca = streaks(sessions, i.today, i.restWeeks)
  const facts: Record<ConquistaDef['id'], { value: number; on: string | null; focus?: string }> = {
    'casca-grossa': { value: casca.unlockedOn ? Math.max(4, casca.current) : casca.current, on: casca.unlockedOn },
    'cem-horas': { value: round1(minutes / 60), on: cemOn },
    arsenal: { value: firsts.length, on: firsts[24] ?? null },
    especialista: { value: focusCount, on: especialistaOn, focus },
    'a-volta': { value: voltaOn ? 1 : 0, on: voltaOn },
    centuriao: { value: sessions.length, on: sessions[99]?.session_date ?? null },
  }

  return CONQUISTAS.map((def) => {
    const f = facts[def.id]
    const unlocked = f.on != null
    const progress = unlocked ? 1 : Math.min(0.999, f.value / def.target)
    return {
      ...def,
      value: f.value,
      remaining: unlocked ? 0 : round1(Math.max(0, def.target - f.value)),
      progress,
      state: unlocked ? 'unlocked' : f.value > 0 ? 'progress' : 'locked',
      unlockedOn: f.on,
      ...(f.focus ? { focus: f.focus } : {}),
    }
  })
}

/** Prochaine distinction accessible par l'effort : la plus avancée parmi celles non acquises (A Volta exclue). */
export function nextConquista(list: Conquista[]): Conquista | null {
  return list.filter((c) => c.state !== 'unlocked' && c.id !== 'a-volta').sort((a, b) => b.progress - a.progress)[0] ?? null
}
