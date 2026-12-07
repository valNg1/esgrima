// Moteur Fighter XP : calcul déterministe à partir des données existantes (Journal + capsules).
// Aucune donnée stockée : tout est recalculé, donc une séance modifiée ou supprimée met le total à jour,
// et rien ne peut être compté deux fois. Les heures collectives du club ne sont jamais utilisées.
import type { Experience, Technique, TrainingSession } from '../types'
import { FIGHTER_STATUSES, HISTORICAL_RULES, SWITCH_AT, SWITCH_DATE, XP_RULES, type FighterStatus } from './fighterConfig'
import { practiceDays } from './practiceDates'

export interface FighterXp {
  training: { minutes: number; xp: number; sessions: number; missingDuration: number }
  /** Techniques pratiquées (toutes dates) : indicateur d'arsenal, sans points depuis la bascule. */
  capsules: { count: number; xp: number; ids: string[] }
  /** Reprise historique : pratiques datées avant la bascule, ancien barème (20 / 10). */
  historical: { firstPractices: number; consolidations: number; xp: number }
  /** Techniques acquises (ARB-01) : +100, diminué des 20 points historiques déjà attribués. */
  acquired: { count: number; xp: number; ids: string[] }
  /** Consolidations réussies depuis la bascule. */
  consolidations: { count: number; xp: number }
  /** Techniques déjà créditées de points historiques et pas encore acquises (rapporteront +80). */
  historicalNotAcquired: number
  technical: number
  total: number
}

const hasVideo = (t: Technique) => typeof t.video_url === 'string' && t.video_url.trim() !== ''

type TechInput = { experiences: Experience[]; techniques: Technique[]; me: string; today: string }

/** Dates de réussite (efficacité ≥ 4, à partir de la bascule) par technique acquérable (fiche + vidéo). */
function successDatesOf(i: TechInput): Map<string, Set<string>> {
  const byId = new Map(i.techniques.map((t) => [t.id, t]))
  const out = new Map<string, Set<string>>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || e.experienced_on > i.today || e.experienced_on < SWITCH_DATE) continue
    const t = byId.get(e.technique_id)
    if (!t || !hasVideo(t) || (e.efficacy ?? 0) < XP_RULES.minEfficacy) continue
    if (!out.has(t.id)) out.set(t.id, new Set())
    out.get(t.id)!.add(e.experienced_on)
  }
  return out
}

/** Événements techniques datés (ARB-01) : une acquisition par technique (première date), puis les consolidations réussies. */
export function technicalEvents(i: TechInput): { acquisitions: { id: string; date: string }[]; consolidations: { id: string; date: string }[] } {
  const acquisitions: { id: string; date: string }[] = []
  const consolidations: { id: string; date: string }[] = []
  for (const [id, set] of successDatesOf(i)) {
    const [first, ...rest] = [...set].sort()
    acquisitions.push({ id, date: first })
    for (const d of rest) consolidations.push({ id, date: d })
  }
  return { acquisitions, consolidations }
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

  // Arsenal + reprise historique (pratiques avant la bascule).
  const days = practiceDays(i)
  const ids = [...days.keys()].sort()
  let histFirst = 0
  let histCons = 0
  const histCredited = new Set<string>()
  const switchAt = Date.parse(SWITCH_AT)
  const before = (created: string | undefined) => !created || Date.parse(created) < switchAt
  const histDays = practiceDays({ ...i, experiences: i.experiences.filter((e) => before(e.created_at)), sessions: i.sessions.filter((s) => before(s.created_at)) })
  for (const [id, dates] of histDays) {
    const before = dates.filter((d) => d < SWITCH_DATE)
    if (before.length) { histFirst++; histCredited.add(id); histCons += before.length - 1 }
  }
  const historicalXp = histFirst * HISTORICAL_RULES.perFirstPractice + histCons * HISTORICAL_RULES.perConsolidation

  const successDates = successDatesOf(i)
  const acquiredIds = [...successDates.keys()].sort()
  const acquiredXp = acquiredIds.reduce((n, id) => n + XP_RULES.perAcquired - (histCredited.has(id) ? HISTORICAL_RULES.perFirstPractice : 0), 0)
  const consolidations = [...successDates.values()].reduce((n, d) => n + d.size - 1, 0)
  const consolidationXp = consolidations * XP_RULES.perConsolidation

  const technical = historicalXp + acquiredXp + consolidationXp
  return {
    training: { minutes, xp: trainingXp, sessions: counted, missingDuration: missing },
    capsules: { count: ids.length, xp: histFirst * HISTORICAL_RULES.perFirstPractice, ids },
    historical: { firstPractices: histFirst, consolidations: histCons, xp: historicalXp },
    acquired: { count: acquiredIds.length, xp: acquiredXp, ids: acquiredIds },
    consolidations: { count: consolidations, xp: consolidationXp },
    historicalNotAcquired: [...histCredited].filter((id) => !successDates.has(id)).length,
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
  /** 0..1 vers le statut suivant (capital de points uniquement). */
  progress: number
  conditions: StatusCondition[]
  missing: StatusCondition[]
}

export interface Measures { hours: number; techniques: number; xp: number }

const round1 = (n: number) => Math.round(n * 10) / 10
const reaches = (s: FighterStatus, m: Measures) => m.xp >= s.minXp

export function fighterStatus(m: Measures, statuses: FighterStatus[] = FIGHTER_STATUSES): StatusProgress {
  let idx = 0
  for (let k = 1; k < statuses.length; k++) { if (reaches(statuses[k], m)) idx = k; else break }
  const current = statuses[idx]
  const next = statuses[idx + 1] ?? null
  if (!next) return { current, next: null, progress: 1, conditions: [], missing: [] }
  // Revue PO 07/12/2026 : une seule condition, le capital de points (heures et techniques ne sont plus bloquantes).
  const defs: [ConditionKey, string, number, number, number][] = [['xp', 'Points d’expérience', m.xp, next.minXp, current.minXp]]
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
