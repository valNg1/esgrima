// Dates de pratique du membre, sans doublon : base commune de la Garra, des Conquistas et des missions.
import type { Experience, Technique, TrainingSession } from '../types'

/** Source unique de la pratique technique : pour chaque capsule de la bibliothèque visible, dates distinctes où le membre
 *  l'a pratiquée — via une expérience notée OU une séance du Journal (saisie à la main ou importée) qui la liste.
 *  Membre seul, dates passées, une date comptée une seule fois quelle que soit la source. */
export function practiceDays(i: { experiences: Experience[]; techniques: Technique[]; me: string; today: string; sessions?: TrainingSession[] }): Map<string, string[]> {
  const library = new Set(i.techniques.map((t) => t.id))
  const days = new Map<string, Set<string>>()
  const add = (id: string, d: string) => {
    if (!library.has(id) || d > i.today) return
    if (!days.has(id)) days.set(id, new Set())
    days.get(id)!.add(d)
  }
  for (const e of i.experiences) if (e.owner_id === i.me) add(e.technique_id, e.experienced_on)
  for (const s of i.sessions ?? []) if (s.owner_id === i.me) for (const id of s.technique_ids ?? []) add(id, s.session_date)
  return new Map([...days].map(([id, d]) => [id, [...d].sort()]))
}

/** Séances passées du membre, triées par date. */
export function mySessions(sessions: TrainingSession[], me: string, today: string): TrainingSession[] {
  return sessions.filter((s) => s.owner_id === me && s.session_date <= today).sort((a, b) => a.session_date.localeCompare(b.session_date) || a.id.localeCompare(b.id))
}
