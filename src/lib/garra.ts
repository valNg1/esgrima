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
