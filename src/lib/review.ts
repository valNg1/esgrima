import type { Experience, Technique } from '../types'
import { daysBetween, formatDateFr } from './dates'

export interface ReviewItem { technique: Technique; reason: string; level: 0 | 1 | 2; days: number }

const STALE_DAYS = 21

function score(e: Experience): number {
  if (e.efficacy != null) return e.efficacy
  if (e.rating != null) return e.rating
  return e.feeling === 'difficulte' ? 2 : e.feeling === 'partiel' ? 3 : 4
}

export function reviewPlan({ techniques, experiences, me, today, limit = 5 }: { techniques: Technique[]; experiences: Experience[]; me: string; today: string; limit?: number }): ReviewItem[] {
  const last = new Map<string, Experience>()
  for (const e of experiences) {
    if (e.owner_id !== me) continue
    const cur = last.get(e.technique_id)
    if (!cur || e.experienced_on > cur.experienced_on || (e.experienced_on === cur.experienced_on && e.created_at > cur.created_at)) last.set(e.technique_id, e)
  }
  const out: ReviewItem[] = []
  for (const t of techniques) {
    const e = last.get(t.id)
    if (t.owner_id === me && t.last_reviewed_at && daysBetween(t.last_reviewed_at.slice(0, 10), today) < STALE_DAYS && (!e || t.last_reviewed_at.slice(0, 10) >= e.experienced_on)) continue
    if (!e) { out.push({ technique: t, reason: 'Jamais pratiquée', level: 2, days: Infinity }); continue }
    const s = score(e)
    const days = daysBetween(e.experienced_on, today)
    if (s <= 2) out.push({ technique: t, reason: `Jugée difficile (${s}★) le ${formatDateFr(e.experienced_on)}`, level: 0, days })
    else if (s === 3 && days >= 7) out.push({ technique: t, reason: `Mitigée il y a ${days} jours`, level: 1, days })
    else if (days >= STALE_DAYS) out.push({ technique: t, reason: `Pas travaillée depuis ${days} jours`, level: 1, days })
  }
  return out.sort((a, b) => a.level - b.level || (a.level === 2 ? a.technique.name.localeCompare(b.technique.name) : b.days - a.days)).slice(0, limit)
}
