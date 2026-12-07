// GARRA — challenge hebdomadaire personnel. Remis à zéro chaque lundi. Aucun retrait d'XP ni de statut.
import type { Experience, Technique, TrainingSession } from '../types'
import { GARRA_LIMITS, type GarraGoals } from './fighterConfig'
import { addDays } from './dates'
import { weekKey } from './journal'
import { mySessions, practiceDays } from './practiceDates'

export interface GarraItem { key: keyof GarraGoals; label: string; done: number; goal: number }

export interface GarraWeek {
  weekStart: string
  weekEnd: string
  items: GarraItem[]
  /** 0..100, ou null pendant une semaine de repos. */
  score: number | null
  /** Part d'un objectif élémentaire dans le score (25 % avec les objectifs initiaux). */
  stepPercent: number
  complete: boolean
  rest: boolean
  remaining: { key: keyof GarraGoals; count: number }[]
}

export function clampGoals(g: GarraGoals): GarraGoals {
  const c = (k: keyof GarraGoals) => Math.min(GARRA_LIMITS[k].max, Math.max(GARRA_LIMITS[k].min, Math.round(Number(g[k]) || 0)))
  const out = { sessions: c('sessions'), newTechniques: c('newTechniques'), consolidations: c('consolidations') }
  if (out.sessions + out.newTechniques + out.consolidations === 0) out.sessions = 1
  return out
}

export function garraWeek(i: { sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string; goals: GarraGoals; rest: boolean }): GarraWeek {
  const goals = clampGoals(i.goals)
  const start = weekKey(i.today)
  const inWeek = (d: string) => d >= start && d <= i.today
  const sessions = mySessions(i.sessions, i.me, i.today).filter((s) => inWeek(s.session_date)).length
  let fresh = 0
  let cons = 0
  for (const dates of practiceDays(i).values()) {
    if (inWeek(dates[0])) fresh++
    cons += dates.slice(1).filter(inWeek).length
  }
  const done: GarraGoals = { sessions, newTechniques: fresh, consolidations: cons }
  const items = (Object.keys(GARRA_LIMITS) as (keyof GarraGoals)[])
    .filter((k) => goals[k] > 0)
    .map((k) => ({ key: k, label: GARRA_LIMITS[k].label, done: done[k], goal: goals[k] }))
  const total = items.reduce((n, it) => n + it.goal, 0)
  const achieved = items.reduce((n, it) => n + Math.min(it.done, it.goal), 0)
  const score = i.rest ? null : Math.round((100 * achieved) / total)
  return {
    weekStart: start,
    weekEnd: addDays(start, 6),
    items,
    score,
    stepPercent: Math.round(100 / total),
    complete: !i.rest && achieved === total,
    rest: i.rest,
    remaining: items.filter((it) => it.done < it.goal).map((it) => ({ key: it.key, count: it.goal - it.done })),
  }
}

export interface GarraObjective { id: string; label: string; weight: number; done: boolean }

const ORDINAL = ['Premier', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième', 'Sixième', 'Septième']
const UNIT_LABEL: Record<keyof GarraGoals, (n: number) => string> = {
  sessions: (n) => `${ORDINAL[n] ?? `${n + 1}e`} entraînement`,
  newTechniques: (n) => (n === 0 ? 'Apprendre une nouvelle technique' : `Apprendre une ${n + 1}e nouvelle technique`),
  consolidations: (n) => (n === 0 ? 'Consolider une technique connue' : `Consolider une ${n + 1}e technique connue`),
}

/** Sprint 2 (DEC-UX2-08) : objectifs élémentaires de la semaine, chacun de même poids (25 % avec la règle initiale). */
export function garraObjectives(w: GarraWeek): { objectives: GarraObjective[]; custom: boolean; explanation: string } {
  const objectives: GarraObjective[] = []
  for (const it of w.items) for (let n = 0; n < it.goal; n++) objectives.push({ id: `${it.key}-${n}`, label: UNIT_LABEL[it.key](n), weight: 0, done: n < it.done })
  const weight = objectives.length ? 100 / objectives.length : 0
  for (const o of objectives) o.weight = weight
  const goalOf = (k: keyof GarraGoals) => w.items.find((i) => i.key === k)?.goal ?? 0
  const custom = !(goalOf('sessions') === 2 && goalOf('newTechniques') === 1 && goalOf('consolidations') === 1)
  const pct = Number.isInteger(weight) ? `${weight} %` : `environ ${Math.round(weight)} %`
  const explanation = custom
    ? `Objectifs personnalisés : ${objectives.length} objectifs cette semaine, chacun vaut ${pct} de ton engagement.`
    : 'Règle initiale : 4 objectifs de 25 % chacun — deux entraînements, une nouvelle technique et une consolidation.'
  return { objectives, custom, explanation }
}
