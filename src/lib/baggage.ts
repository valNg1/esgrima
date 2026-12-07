// Bagage technique : capsules distinctes que le pratiquant a explorées ET évaluées lui-même.
// Une capsule seulement disponible dans la bibliothèque collective ne compte pas.
// Les notes sont un ressenti personnel : elles ne certifient aucune maîtrise.
import type { Experience, Technique, TrainingSession } from '../types'
import { practiceDays } from './practiceDates'
import { weekKey } from './journal'
import { capsuleDate, isoWeek } from './weeklyActivity'
import { PERSONA_CONFIG, TECHNIQUE_LEVELS, levelFor, type LevelProgress, type PersonaLevel } from './personas'

export interface ExploredCapsule {
  technique: Technique
  last: Experience
  count: number
  score: number
  learnedOn: string
  weekLabel: string
}

export interface TechnicalBaggage {
  taught: Technique[]
  explored: ExploredCapsule[]
  /** Capsules pratiquées en séance (Journal, imports compris) mais pas encore évaluées par le membre. */
  practicedNotEvaluated: Technique[]
  toConsolidate: ExploredCapsule[]
  positive: ExploredCapsule[]
  count: number
  level: PersonaLevel
  progress: LevelProgress
}

export function experienceScore(e: Experience): number {
  if (e.efficacy != null) return e.efficacy
  if (e.rating != null) return e.rating
  return e.feeling === 'difficulte' ? 2 : e.feeling === 'partiel' ? 3 : 4
}

export function technicalBaggage(i: { techniques: Technique[]; experiences: Experience[]; me: string; sessions?: TrainingSession[]; today?: string }): TechnicalBaggage {
  const byId = new Map(i.techniques.map((t) => [t.id, t]))
  const last = new Map<string, Experience>()
  const counts = new Map<string, number>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || !byId.has(e.technique_id)) continue
    counts.set(e.technique_id, (counts.get(e.technique_id) ?? 0) + 1)
    const cur = last.get(e.technique_id)
    if (!cur || e.experienced_on > cur.experienced_on || (e.experienced_on === cur.experienced_on && e.created_at > cur.created_at)) last.set(e.technique_id, e)
  }
  const explored: ExploredCapsule[] = [...last].map(([id, e]) => {
    const t = byId.get(id)!
    const learnedOn = capsuleDate(t)
    return { technique: t, last: e, count: counts.get(id) ?? 1, score: experienceScore(e), learnedOn, weekLabel: `S${isoWeek(weekKey(learnedOn))}` }
  }).sort((a, b) => a.learnedOn.localeCompare(b.learnedOn) || a.technique.name.localeCompare(b.technique.name))
  const progress = levelFor(TECHNIQUE_LEVELS, explored.length)
  const practiced = i.sessions && i.today ? practiceDays({ ...i, sessions: i.sessions, today: i.today }) : new Map<string, string[]>()
  const practicedNotEvaluated = i.techniques.filter((t) => practiced.has(t.id) && !last.has(t.id))
  return {
    taught: i.techniques,
    explored,
    practicedNotEvaluated,
    toConsolidate: explored.filter((e) => e.score < PERSONA_CONFIG.positiveFromStars),
    positive: explored.filter((e) => e.score >= PERSONA_CONFIG.positiveFromStars),
    count: explored.length,
    level: progress.level,
    progress,
  }
}
