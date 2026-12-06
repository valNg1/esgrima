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

export interface StatusProgress {
  current: FighterStatus
  next: FighterStatus | null
  /** XP minimum restant à acquérir pour le prochain statut (total ou dimension manquante). */
  remaining: number
  progress: number
  needs: { total: number; training: number; technical: number }
  blockedBy: { status: string; dimension: 'training' | 'technical'; missing: number } | null
}

const reaches = (s: FighterStatus, x: { total: number; training: number; technical: number }) =>
  x.total >= s.minXp && x.training >= s.minTraining && x.technical >= s.minTechnical

export function fighterStatus(x: { total: number; training: number; technical: number }, statuses: FighterStatus[] = FIGHTER_STATUSES): StatusProgress {
  let idx = 0
  for (let k = 1; k < statuses.length; k++) { if (reaches(statuses[k], x)) idx = k; else break }
  const current = statuses[idx]
  const next = statuses[idx + 1] ?? null
  if (!next) return { current, next: null, remaining: 0, progress: 1, needs: { total: 0, training: 0, technical: 0 }, blockedBy: null }
  const needs = {
    total: Math.max(0, next.minXp - x.total),
    training: Math.max(0, next.minTraining - x.training),
    technical: Math.max(0, next.minTechnical - x.technical),
  }
  const remaining = Math.max(needs.total, needs.training, needs.technical)
  const span = next.minXp - current.minXp
  const ratios = [Math.min(1, (x.total - current.minXp) / span)]
  if (next.minTraining > 0) ratios.push(Math.min(1, x.training / next.minTraining))
  if (next.minTechnical > 0) ratios.push(Math.min(1, x.technical / next.minTechnical))
  const progress = Math.max(0, Math.min(...ratios))
  const blockedBy = needs.total === 0 && (needs.training > 0 || needs.technical > 0)
    ? { status: next.name, dimension: needs.technical >= needs.training ? 'technical' as const : 'training' as const, missing: Math.max(needs.training, needs.technical) }
    : null
  return { current, next, remaining, progress, needs, blockedBy }
}

export function statusOf(xp: FighterXp): StatusProgress {
  return fighterStatus({ total: xp.total, training: xp.training.xp, technical: xp.technical })
}
