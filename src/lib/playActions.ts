// « À toi de jouer » : actions personnelles réellement à faire, jamais fictives ni déjà terminées.
import type { ActionItem, Experience, GiftEvent, Lesson, Role, Technique, TrainingSession } from '../types'
import { daysBetween, formatDateFr } from './dates'
import { weekKey } from './journal'
import { reviewPlan } from './review'
import { canManage } from './roles'

export type PlayKind = 'rate' | 'hours' | 'review' | 'gift' | 'task' | 'lesson'

export interface PlayAction {
  key: string
  kind: PlayKind
  title: string
  detail: string
  to: string
}

export interface PlayInput {
  today: string
  me: string
  role: Role
  sessions: TrainingSession[]
  techniques: Technique[]
  experiences: Experience[]
  gifts: GiftEvent[]
  actions: ActionItem[]
  lessons: Lesson[]
}

const RECENT_DAYS = 30
const MAX = 5
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`

export function buildPlayActions(i: PlayInput): PlayAction[] {
  const out: PlayAction[] = []
  const mine = i.sessions
    .filter((s) => s.owner_id === i.me && s.session_date <= i.today && daysBetween(s.session_date, i.today) < RECENT_DAYS)
    .sort((a, b) => b.session_date.localeCompare(a.session_date))

  const unrated = mine.filter((s) => s.rating == null)
  if (unrated[0]) {
    out.push({ key: 'rate-session', kind: 'rate', title: `Évaluer ta séance du ${formatDateFr(unrated[0].session_date)}`,
      detail: unrated.length > 1 ? `${plural(unrated.length, 'séance', 'séances')} à évaluer` : 'Une étoile suffit', to: `/journal#seance-${unrated[0].id}` })
  }

  const noDuration = mine.filter((s) => s.duration_min == null)
  if (noDuration[0]) {
    out.push({ key: 'hours-session', kind: 'hours', title: 'Renseigner la durée de ta séance',
      detail: `Séance du ${formatDateFr(noDuration[0].session_date)}`, to: `/journal#seance-${noDuration[0].id}` })
  }

  const thisWeek = weekKey(i.today)
  if (!noDuration[0] && !mine.some((s) => weekKey(s.session_date) === thisWeek && s.duration_min != null)) {
    out.push({ key: 'hours-week', kind: 'hours', title: 'Renseigner tes heures de la semaine', detail: 'Ajoute ta séance pour suivre ton intensité', to: '/journal?nouvelle=1' })
  }

  const review = reviewPlan({ techniques: i.techniques, experiences: i.experiences, me: i.me, today: i.today, limit: 50 })
  if (review[0]) {
    out.push({ key: 'review', kind: 'review', title: `Réviser ${review[0].technique.name}`,
      detail: review.length > 1 ? `${review[0].reason} · ${plural(review.length, 'technique', 'techniques')} à réviser` : review[0].reason, to: '/chief-of-staff' })
  }

  if (canManage(i.role)) {
    const lesson = i.lessons
      .filter((l) => l.planned_date && l.planned_date >= i.today && daysBetween(i.today, l.planned_date) <= 7 && l.status === 'preparation')
      .sort((a, b) => a.planned_date!.localeCompare(b.planned_date!))[0]
    if (lesson) out.push({ key: 'lesson', kind: 'lesson', title: `Préparer : ${lesson.title}`, detail: `Cours du ${formatDateFr(lesson.planned_date)}`, to: '/cours' })
  }

  const unopened = i.gifts.filter((g) => g.owner_id === i.me && g.gift_id && !g.opened_at).length
  if (unopened) out.push({ key: 'gifts', kind: 'gift', title: `${plural(unopened, 'cadeau', 'cadeaux')} à ouvrir`, detail: 'Um presente pra você', to: '/presentes' })

  const pending = i.actions.filter((a) => a.owner_id === i.me && !a.done)
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
  if (pending[0]) {
    const late = pending.filter((a) => a.due_date && a.due_date < i.today).length
    out.push({ key: 'tasks', kind: 'task', title: pending.length > 1 ? `${plural(pending.length, 'tâche', 'tâches')} en attente` : pending[0].title,
      detail: late ? `${plural(late, 'tâche en retard', 'tâches en retard')}` : pending[0].due_date ? `Pour le ${formatDateFr(pending[0].due_date)}` : 'Tâche personnelle', to: '/chief-of-staff' })
  }

  return out.slice(0, MAX)
}
