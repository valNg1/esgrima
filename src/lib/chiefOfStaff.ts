import type { ActionItem, Lesson, Role, SeasonEvent, Technique, TrainingSession } from '../types'
import { canManage } from './roles'
import { daysBetween } from './dates'
import { upcomingEvents } from './season'

export type PriorityLevel = 'haute' | 'moyenne' | 'basse'
export type PriorityKind = 'onboarding' | 'training_gap' | 'uncertain_notes' | 'lesson_to_prepare' | 'season_deadline' | 'overdue_actions' | 'debrief_missing'

export interface Priority {
  kind: PriorityKind
  level: PriorityLevel
  title: string
  detail: string
  to: string
}

export interface BriefingInput {
  today: string
  role: Role
  techniques: Technique[]
  sessions: TrainingSession[]
  lessons: Lesson[]
  events: SeasonEvent[]
  actions: ActionItem[]
  me?: string
}

export interface Briefing {
  headline: string
  priorities: Priority[]
  toReview: Technique[]
}

const RANK: Record<PriorityLevel, number> = { haute: 0, moyenne: 1, basse: 2 }

export function buildBriefing(i: BriefingInput): Briefing {
  const p: Priority[] = []
  const staff = canManage(i.role)

  if (!i.techniques.length && !i.sessions.length) {
    p.push({ kind: 'onboarding', level: 'haute', title: 'Initialiser la bibliothèque', detail: 'Importer les notes d’entraînement pour créer les premières fiches.', to: staff ? '/admin' : '/bibliotheque' })
  }

  const last = i.sessions.map((s) => s.session_date).filter((d) => d <= i.today).sort().at(-1)
  if (i.sessions.length && last && daysBetween(last, i.today) > 7) {
    p.push({ kind: 'training_gap', level: 'haute', title: `Aucune séance depuis ${daysBetween(last, i.today)} jours`, detail: 'Consigner la prochaine séance dans le journal.', to: '/journal' })
  }

  const unc = i.techniques.filter((t) => t.uncertain && (!i.me || t.owner_id === i.me)).length
  if (unc) {
    p.push({ kind: 'uncertain_notes', level: 'moyenne', title: `${unc} note${unc > 1 ? 's' : ''} à valider`, detail: 'Interprétations techniques incertaines issues de l’import.', to: '/bibliotheque?incertaines=1' })
  }

  if (staff) {
    for (const l of i.lessons) {
      if (l.status !== 'preparation' || !l.planned_date) continue
      const d = daysBetween(i.today, l.planned_date)
      if (d >= 0 && d <= 7) p.push({ kind: 'lesson_to_prepare', level: d <= 2 ? 'haute' : 'moyenne', title: `Préparer « ${l.title} »`, detail: `Cours prévu dans ${d} jour${d > 1 ? 's' : ''}.`, to: '/cours' })
    }
    const noDebrief = i.lessons.filter((l) => l.status === 'donne' && !l.debrief).length
    if (noDebrief) p.push({ kind: 'debrief_missing', level: 'basse', title: `${noDebrief} cours sans débrief`, detail: 'Capitaliser ce qui a fonctionné.', to: '/cours' })
  }

  const next = upcomingEvents(i.events, i.today, 1)[0]
  if (next && daysBetween(i.today, next.event_date) <= 30) {
    const d = daysBetween(i.today, next.event_date)
    p.push({ kind: 'season_deadline', level: d <= 7 ? 'haute' : 'moyenne', title: `${next.title} dans ${d} jour${d > 1 ? 's' : ''}`, detail: 'Ajuster le plan d’entraînement de la saison.', to: '/saison' })
  }

  const overdue = i.actions.filter((a) => !a.done && a.due_date && a.due_date < i.today).length
  if (overdue) p.push({ kind: 'overdue_actions', level: 'moyenne', title: `${overdue} action${overdue > 1 ? 's' : ''} en retard`, detail: 'Replanifier ou clôturer.', to: '/chief-of-staff' })

  const toReview = i.techniques
    .filter((t) => (t.mastery ?? 0) < 4)
    .sort((a, b) => {
      if (!a.last_reviewed_at && b.last_reviewed_at) return -1
      if (a.last_reviewed_at && !b.last_reviewed_at) return 1
      return (a.last_reviewed_at ?? '').localeCompare(b.last_reviewed_at ?? '') || (a.mastery ?? 0) - (b.mastery ?? 0)
    })
    .slice(0, 5)

  p.sort((a, b) => RANK[a.level] - RANK[b.level])
  const headline = !i.techniques.length
    ? 'Commencer par alimenter la bibliothèque technique.'
    : p.length
      ? `${p.length} point${p.length > 1 ? 's' : ''} d’attention aujourd’hui.`
      : 'Rien d’urgent : séance de révision conseillée.'
  return { headline, priorities: p, toReview }
}
