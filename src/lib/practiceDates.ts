// Dates de pratique du membre, sans doublon : base commune de la Garra, des Conquistas et des missions.
import type { Experience, Technique, TrainingSession } from '../types'

/** Pour chaque technique de la bibliothèque visible : dates de pratique distinctes, triées (membre seul, dates passées). */
export function practiceDays(i: { experiences: Experience[]; techniques: Technique[]; me: string; today: string }): Map<string, string[]> {
  const library = new Set(i.techniques.map((t) => t.id))
  const days = new Map<string, Set<string>>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || !library.has(e.technique_id) || e.experienced_on > i.today) continue
    if (!days.has(e.technique_id)) days.set(e.technique_id, new Set())
    days.get(e.technique_id)!.add(e.experienced_on)
  }
  return new Map([...days].map(([id, d]) => [id, [...d].sort()]))
}

/** Séances passées du membre, triées par date. */
export function mySessions(sessions: TrainingSession[], me: string, today: string): TrainingSession[] {
  return sessions.filter((s) => s.owner_id === me && s.session_date <= today).sort((a, b) => a.session_date.localeCompare(b.session_date) || a.id.localeCompare(b.id))
}
