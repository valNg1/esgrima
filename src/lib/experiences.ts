import type { Experience, ExperienceContext, ExperienceFeeling, SessionType, TrainingSession } from '../types'

export const CONTEXTS: { value: ExperienceContext; label: string }[] = [
  { value: 'cours', label: 'Cours' },
  { value: 'drill', label: 'Drill' },
  { value: 'randori', label: 'Randori' },
  { value: 'competition', label: 'Compétition' },
]

export const FEELINGS: { value: ExperienceFeeling; label: string; symbol: string }[] = [
  { value: 'reussi', label: 'Réussi', symbol: '✓' },
  { value: 'partiel', label: 'En partie', symbol: '≈' },
  { value: 'difficulte', label: 'Difficulté', symbol: '!' },
]

export const contextLabel = (c: ExperienceContext) => CONTEXTS.find((x) => x.value === c)?.label ?? c
export const feeling = (f: ExperienceFeeling) => FEELINGS.find((x) => x.value === f) ?? FEELINGS[0]

export interface ExperienceDraft {
  context: ExperienceContext | null
  feeling: ExperienceFeeling | null
  experienced_on: string
  comment: string
}

export function validateExperience(d: ExperienceDraft, today: string): string[] {
  const e: string[] = []
  if (!d.context) e.push('Choisis le contexte.')
  if (!d.feeling) e.push('Choisis ton ressenti.')
  if (!d.experienced_on) e.push('Indique une date.')
  else if (d.experienced_on > today) e.push('La date ne peut pas être dans le futur.')
  if (d.comment.length > 5000) e.push('Commentaire limité à 5000 caractères.')
  return e
}

const newestFirst = (a: Experience, b: Experience) => b.experienced_on.localeCompare(a.experienced_on) || b.created_at.localeCompare(a.created_at)

export function recentExperiences(list: Experience[], n: number, difficultiesOnly = false): Experience[] {
  return list.filter((e) => !difficultiesOnly || e.feeling === 'difficulte').sort(newestFirst).slice(0, n)
}

export function progressSummary(list: Experience[]) {
  const dates = list.map((e) => e.experienced_on).sort()
  return {
    total: list.length,
    reussi: list.filter((e) => e.feeling === 'reussi').length,
    partiel: list.filter((e) => e.feeling === 'partiel').length,
    difficulte: list.filter((e) => e.feeling === 'difficulte').length,
    firstDate: dates[0] ?? null,
    lastDate: dates.at(-1) ?? null,
    sessions: new Set(list.map((e) => e.session_id).filter(Boolean)).size,
    lastDifficulty: recentExperiences(list, 1, true)[0] ?? null,
  }
}

export interface SessionPlan {
  sessionId: string | null
  create: { session_date: string; session_type: SessionType; technique_ids: string[] } | null
  techniqueIds: string[] | null
}

export function planExperienceSession(input: { techniqueId: string; date: string; context: ExperienceContext }, sessions: TrainingSession[]): SessionPlan {
  const existing = sessions.find((s) => s.session_date === input.date)
  if (existing) {
    return { sessionId: existing.id, create: null, techniqueIds: existing.technique_ids.includes(input.techniqueId) ? null : [...existing.technique_ids, input.techniqueId] }
  }
  return { sessionId: null, create: { session_date: input.date, session_type: input.context === 'competition' ? 'competition' : 'cours', technique_ids: [input.techniqueId] }, techniqueIds: null }
}

export function groupBySession(list: Experience[]) {
  const groups = new Map<string, { key: string; date: string; sessionId: string | null; items: Experience[] }>()
  for (const e of [...list].sort((a, b) => b.experienced_on.localeCompare(a.experienced_on) || a.created_at.localeCompare(b.created_at))) {
    const key = e.session_id ?? `day:${e.experienced_on}`
    const g = groups.get(key) ?? { key, date: e.experienced_on, sessionId: e.session_id, items: [] }
    g.items.push(e)
    groups.set(key, g)
  }
  return [...groups.values()]
}
