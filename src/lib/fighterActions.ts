// « À toi de jouer » : le Chief of Staff devient moteur de progression. 3 actions maximum, réalisables tout de suite,
// avec les XP annoncés selon le barème réel (crédités seulement une fois l'action réellement effectuée).
import type { Experience, Technique, TrainingSession } from '../types'
import { XP_RULES } from './fighterConfig'
import type { FighterXp, StatusProgress } from './fighterXp'
import { experienceScore } from './baggage'
import { daysBetween, formatDateFr } from './dates'
import { weekKey } from './journal'
import { capsuleDate } from './weeklyActivity'

export type FighterActionKind = 'session' | 'consolidate' | 'capsule' | 'train'

export interface FighterAction {
  key: string
  kind: FighterActionKind
  title: string
  benefit: string
  xp: string
  to: string
}

const MAX = 3
const STALE_DAYS = 14
const HEAVY_RATIO = 2

export function buildFighterActions(i: {
  sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string; xp: FighterXp; status: StatusProgress
}): FighterAction[] {
  const { xp, status } = i
  const target = status.next ? ` · vers ${status.next.name}` : ''
  const needTech = !!status.next && status.needs.technical > 0
  const needTrain = !!status.next && status.needs.training > 0
  const trainingHeavy = xp.training.xp >= 30 && xp.training.xp >= HEAVY_RATIO * xp.technical
  const techHeavy = xp.technical >= 40 && xp.technical >= HEAVY_RATIO * xp.training.xp
  const scored: { a: FighterAction; score: number }[] = []

  const incomplete = i.sessions
    .filter((s) => s.owner_id === i.me && s.session_date <= i.today && s.duration_min == null && daysBetween(s.session_date, i.today) <= 60)
    .sort((a, b) => b.session_date.localeCompare(a.session_date))[0]
  if (incomplete) {
    scored.push({ score: 3 + (techHeavy ? 1 : 0) + (needTrain ? 1 : 0), a: {
      key: `session-${incomplete.id}`, kind: 'session', title: `Renseigner ta séance du ${formatDateFr(incomplete.session_date)}`,
      benefit: `Indique sa durée : tes heures comptent${target}`, xp: `+${XP_RULES.perHour} XP / heure`, to: `/journal#seance-${incomplete.id}` } })
  }

  const byId = new Map(i.techniques.map((t) => [t.id, t]))
  const last = new Map<string, Experience>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || !byId.has(e.technique_id) || e.experienced_on > i.today) continue
    const cur = last.get(e.technique_id)
    if (!cur || e.experienced_on > cur.experienced_on || (e.experienced_on === cur.experienced_on && e.created_at > cur.created_at)) last.set(e.technique_id, e)
  }
  const consolidable = [...last.values()]
    .filter((e) => e.experienced_on < i.today && (experienceScore(e) < 4 || daysBetween(e.experienced_on, i.today) >= STALE_DAYS))
    .sort((a, b) => experienceScore(a) - experienceScore(b) || a.experienced_on.localeCompare(b.experienced_on))
  const cons = consolidable[0]
  if (cons) {
    const t = byId.get(cons.technique_id)!
    const weak = experienceScore(cons) < 4
    scored.push({ score: 2 + (weak ? 2 : 0) + (trainingHeavy ? 1 : 0) + (needTech ? 1 : 0), a: {
      key: `consolidate-${t.id}`, kind: 'consolidate', title: `Consolider ${t.name}`,
      benefit: `${weak ? `Notée ${experienceScore(cons)}★` : `Pratiquée il y a ${daysBetween(cons.experienced_on, i.today)} jours`} : retravaille-la et note ta pratique${target}`,
      xp: `+${XP_RULES.perConsolidation} XP`, to: `/capsule/${t.id}?onglet=experiences` } })
  }

  const fresh = i.techniques.filter((t) => !last.has(t.id))
    .sort((a, b) => capsuleDate(b).localeCompare(capsuleDate(a)) || a.name.localeCompare(b.name))
  fresh.slice(0, 2).forEach((t, k) => {
    scored.push({ score: 2 - k * 1.5 + (trainingHeavy ? 3 : 0) + (needTech ? 2 : 0) + (xp.total === 0 ? 1 : 0), a: {
      key: `capsule-${t.id}`, kind: 'capsule', title: `Compléter une capsule : ${t.name}`,
      benefit: `Pratique-la puis note ton expérience : ton bagage technique grandit${target}`, xp: `+${XP_RULES.perCapsule} XP`, to: `/capsule/${t.id}?onglet=experiences` } })
  })

  const trainedThisWeek = i.sessions.some((s) => s.owner_id === i.me && weekKey(s.session_date) === weekKey(i.today) && s.session_date <= i.today)
  if (!trainedThisWeek || techHeavy || needTrain) {
    scored.push({ score: 1 + (techHeavy ? 3 : 0) + (needTrain ? 2 : 0) + (xp.total === 0 ? 1 : 0), a: {
      key: 'train', kind: 'train', title: 'Participer au prochain entraînement',
      benefit: `Consulte le planning, puis enregistre ta séance dans le Journal${target}`, xp: `+${XP_RULES.perHour} XP / heure`, to: '/planning' } })
  }

  const ranked = scored.sort((a, b) => b.score - a.score).map((s) => s.a)
  const picked: FighterAction[] = []
  for (const a of ranked) if (picked.length < MAX && !picked.some((p) => p.kind === a.kind)) picked.push(a)
  for (const a of ranked) if (picked.length < MAX && !picked.includes(a)) picked.push(a)
  return ranked.filter((a) => picked.includes(a))
}
