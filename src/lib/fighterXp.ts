// Moteur Fighter XP : calcul déterministe à partir des données existantes (Journal + capsules).
// Aucune donnée stockée : tout est recalculé, donc une séance modifiée ou supprimée met le total à jour,
// et rien ne peut être compté deux fois. Les heures collectives du club ne sont jamais utilisées.
import type { Experience, Technique, TrainingSession } from '../types'
import { FIGHTER_STATUSES, XP_RULES, type FighterStatus } from './fighterConfig'

export interface FighterXp {
  training: { minutes: number; xp: number; sessions: number; missingDuration: number }
  capsules: { count: number; xp: number; ids: string[] }
  consolidations: { count: number; xp: number }
  technical: number
  total: number
}

export function computeFighterXp(i: { sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string }): FighterXp {
  let minutes = 0
  let counted = 0
  let missing = 0
  for (const s of i.sessions) {
    if (s.owner_id !== i.me || s.session_date > i.today) continue
    if (s.duration_min == null) { missing++; continue }
    minutes += Math.max(0, s.duration_min)
    counted++
  }
  const trainingXp = Math.floor((minutes * XP_RULES.perHour) / 60)

  const library = new Set(i.techniques.map((t) => t.id))
  const days = new Map<string, Set<string>>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || !library.has(e.technique_id) || e.experienced_on > i.today) continue
    if (!days.has(e.technique_id)) days.set(e.technique_id, new Set())
    days.get(e.technique_id)!.add(e.experienced_on)
  }
  const ids = [...days.keys()].sort()
  const consolidations = [...days.values()].reduce((n, d) => n + d.size - 1, 0)
  const capsuleXp = ids.length * XP_RULES.perCapsule
  const consolidationXp = consolidations * XP_RULES.perConsolidation
  const technical = capsuleXp + consolidationXp
  return {
    training: { minutes, xp: trainingXp, sessions: counted, missingDuration: missing },
    capsules: { count: ids.length, xp: capsuleXp, ids },
    consolidations: { count: consolidations, xp: consolidationXp },
    technical,
    total: trainingXp + technical,
  }
}

export type ConditionKey = 'hours' | 'techniques' | 'xp'

export interface StatusCondition {
  key: ConditionKey
  label: string
  value: number
  target: number
  remaining: number
  met: boolean
}

export interface StatusProgress {
  current: FighterStatus
  next: FighterStatus | null
  /** 0..1 — minimum des trois conditions : n'atteint 1 que si TOUTES sont remplies. */
  progress: number
  conditions: StatusCondition[]
  missing: StatusCondition[]
}

export interface Measures { hours: number; techniques: number; xp: number }

const round1 = (n: number) => Math.round(n * 10) / 10
const reaches = (s: FighterStatus, m: Measures) => m.hours >= s.minHours && m.techniques >= s.minTechniques && m.xp >= s.minXp

export function fighterStatus(m: Measures, statuses: FighterStatus[] = FIGHTER_STATUSES): StatusProgress {
  let idx = 0
  for (let k = 1; k < statuses.length; k++) { if (reaches(statuses[k], m)) idx = k; else break }
  const current = statuses[idx]
  const next = statuses[idx + 1] ?? null
  if (!next) return { current, next: null, progress: 1, conditions: [], missing: [] }
  const defs: [ConditionKey, string, number, number, number][] = [
    ['hours', 'Heures d’entraînement', m.hours, next.minHours, current.minHours],
    ['techniques', 'Techniques distinctes pratiquées', m.techniques, next.minTechniques, current.minTechniques],
    ['xp', 'Points d’expérience', m.xp, next.minXp, current.minXp],
  ]
  const conditions = defs.map(([key, label, value, target]) => ({ key, label, value: round1(value), target, remaining: round1(Math.max(0, target - value)), met: value >= target }))
  const ratios = defs.map(([, , value, target, base]) => (target > base ? Math.min(1, Math.max(0, (value - base) / (target - base))) : 1))
  const missing = conditions.filter((c) => !c.met)
  const progress = missing.length ? Math.min(Math.min(...ratios), 0.999) : 1
  return { current, next, progress, conditions, missing }
}

export function statusOf(xp: FighterXp): StatusProgress {
  return fighterStatus({ hours: xp.training.minutes / 60, techniques: xp.capsules.count, xp: xp.total })
}

/** Statuts dont l'exigence de techniques distinctes dépasse le nombre de capsules disponibles. */
export function libraryGaps(available: number, statuses: FighterStatus[] = FIGHTER_STATUSES): { status: string; required: number; missing: number }[] {
  return statuses.filter((s) => s.minTechniques > available).map((s) => ({ status: s.name, required: s.minTechniques, missing: s.minTechniques - available }))
}
