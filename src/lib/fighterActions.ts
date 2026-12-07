// Chief of Staff — moteur de motivation (Sprint GARRA). Évolution du moteur « À toi de jouer » :
// il retient l'objectif pertinent le PLUS ACCESSIBLE parmi : terminer la Garra, débloquer une Conquista,
// enrichir son jeu technique, atteindre le prochain statut. 3 missions maximum.
// Tout est calculé sur les données réelles du membre : aucun gain annoncé qui ne découle du barème.
import type { Experience, Technique, TrainingSession } from '../types'
import { GARRA_LIMITS, PRACTICE_ASSUMPTION, XP_RULES } from './fighterConfig'
import type { FighterXp, StatusProgress } from './fighterXp'
import type { GarraWeek } from './garra'
import type { Conquista } from './conquistas'
import { experienceScore } from './baggage'
import { daysBetween, formatDateFr } from './dates'
import { mySessions, practiceDays } from './practiceDates'
import { capsuleDate } from './weeklyActivity'

export type MissionGoal = 'garra' | 'conquista' | 'enrich' | 'statut' | 'data'

export interface Mission {
  key: string
  goal: MissionGoal
  title: string
  detail: string
  /** Bénéfices concrets : XP du barème, part de Garra, progression de Conquista ou de statut. */
  benefits: string[]
  to: string
  /** Effort estimé (≈ nombre d'actions) : plus il est faible, plus l'objectif est accessible. */
  effort: number
}

const MAX = 3
const GOAL_ORDER: MissionGoal[] = ['data', 'garra', 'conquista', 'statut', 'enrich']
const nf = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })
const plural = (n: number, one: string, many: string) => `${nf(n)} ${n > 1 ? many : one}`
const capsuleLink = (id: string) => `/capsule/${id}?onglet=experiences`

export function buildMissions(i: {
  sessions: TrainingSession[]; experiences: Experience[]; techniques: Technique[]; me: string; today: string
  xp: FighterXp; status: StatusProgress; garra: GarraWeek; conquistas: Conquista[]
}): Mission[] {
  const out: Mission[] = []
  const byId = new Map(i.techniques.map((t) => [t.id, t]))
  const days = practiceDays(i)
  const arsenal = i.conquistas.find((c) => c.id === 'arsenal')
  const arsenalNote = arsenal && arsenal.state !== 'unlocked' ? `Arsenal ${arsenal.value + 1}/${arsenal.target}` : null
  const step = `+${i.garra.stepPercent} % d’engagement`

  // Dernière expérience par technique → candidates à la consolidation (note < 4★ d'abord, puis la plus ancienne).
  const last = new Map<string, Experience>()
  for (const e of i.experiences) {
    if (e.owner_id !== i.me || !days.has(e.technique_id) || e.experienced_on > i.today) continue
    const cur = last.get(e.technique_id)
    if (!cur || e.experienced_on > cur.experienced_on || (e.experienced_on === cur.experienced_on && e.created_at > cur.created_at)) last.set(e.technique_id, e)
  }
  const consolidable = [...last.values()].filter((e) => e.experienced_on < i.today)
    .sort((a, b) => experienceScore(a) - experienceScore(b) || a.experienced_on.localeCompare(b.experienced_on))[0]
  const fresh = i.techniques.filter((t) => !days.has(t.id))
    .sort((a, b) => capsuleDate(b).localeCompare(capsuleDate(a)) || a.name.localeCompare(b.name))[0]

  // Donnée incomplète : une séance sans durée ne rapporte rien tant qu'elle n'est pas complétée.
  const incomplete = mySessions(i.sessions, i.me, i.today).filter((s) => s.duration_min == null && daysBetween(s.session_date, i.today) <= 60).at(-1)
  if (incomplete) {
    out.push({ key: `duree-${incomplete.id}`, goal: 'data', title: `Indique la durée de ta séance du ${formatDateFr(incomplete.session_date)}`,
      detail: 'Tes heures ne comptent qu’une fois la durée renseignée.', benefits: [`+${XP_RULES.perHour} pts / heure`], to: `/journal#seance-${incomplete.id}`, effort: 0.5 })
  }

  // 1. Garra de la semaine
  if (!i.garra.rest && !i.garra.complete) {
    const only = i.garra.remaining.length === 1 && i.garra.remaining[0].count === 1
    for (const r of i.garra.remaining) {
      if (r.key === 'consolidations' && consolidable) {
        const t = byId.get(consolidable.technique_id)!
        out.push({ key: `garra-cons-${t.id}`, goal: 'garra', title: only ? `Consolide ${t.name} et complète ton engagement de la semaine` : `Consolide ${t.name}`,
          detail: experienceScore(consolidable) < 4 ? `Notée ${experienceScore(consolidable)}★ : retravaille-la, puis note ta pratique.` : `Pratiquée le ${formatDateFr(consolidable.experienced_on)} : remets-la au travail.`,
          benefits: [`+${XP_RULES.perConsolidation} pts`, step], to: capsuleLink(t.id), effort: r.count })
      }
      if (r.key === 'newTechniques' && fresh) {
        out.push({ key: `garra-new-${fresh.id}`, goal: 'garra', title: arsenalNote ? `Découvre ${fresh.name} pour enrichir ton Arsenal` : only ? `Découvre ${fresh.name} et complète ton engagement de la semaine` : `Découvre ${fresh.name}`,
          detail: 'Pratique-la à l’entraînement, puis note ton expérience.', benefits: [`+${XP_RULES.perAcquired} pts une fois acquise`, step, ...(arsenalNote ? [arsenalNote] : [])], to: capsuleLink(fresh.id), effort: r.count })
      }
      if (r.key === 'sessions') {
        out.push({ key: 'garra-sessions', goal: 'garra', title: only ? 'Un entraînement de plus et ton engagement de la semaine est complet' : `Encore ${plural(r.count, GARRA_LIMITS.sessions.one, GARRA_LIMITS.sessions.many)} cette semaine`,
          detail: 'Choisis ton créneau, puis enregistre ta séance dans le Journal.', benefits: [`+${XP_RULES.perHour} pts / heure`, step], to: '/planning', effort: r.count })
      }
    }
  }

  // 2. Conquista la plus proche (effort converti en nombre d'actions)
  const effortFor = (c: Conquista) => c.id === 'cem-horas' ? c.remaining / PRACTICE_ASSUMPTION.hoursPerSession : c.remaining
  for (const c of i.conquistas.filter((x) => x.state !== 'unlocked' && x.id !== 'a-volta')) {
    if (c.id === 'cem-horas') out.push({ key: 'cq-cem', goal: 'conquista', title: `Encore ${nf(c.remaining)} heure${c.remaining > 1 ? 's' : ''} pour débloquer Cent heures`, detail: `${nf(c.value)} h sur 100 h d’entraînement personnel.`, benefits: [`+${XP_RULES.perHour} pts / heure`, 'Accomplissement Cent heures'], to: '/planning', effort: effortFor(c) })
    if (c.id === 'centuriao') out.push({ key: 'cq-centuriao', goal: 'conquista', title: `Encore ${plural(c.remaining, 'séance', 'séances')} pour débloquer Centurion`, detail: `${c.value} séances sur 100.`, benefits: ['Accomplissement Centurion'], to: '/planning', effort: effortFor(c) })
    if (c.id === 'arsenal' && fresh) out.push({ key: `cq-arsenal-${fresh.id}`, goal: 'conquista', title: `Découvre ${fresh.name} pour enrichir ton Arsenal`, detail: `Encore ${plural(c.remaining, 'technique', 'techniques')} pour débloquer Arsenal.`, benefits: [`+${XP_RULES.perAcquired} pts une fois acquise`, `Arsenal ${c.value + 1}/${c.target}`], to: capsuleLink(fresh.id), effort: effortFor(c) })
    if (c.id === 'especialista' && c.focus && byId.has(c.focus)) {
      const t = byId.get(c.focus)!
      out.push({ key: `cq-especialista-${t.id}`, goal: 'conquista', title: `Pratique ${t.name} à ${plural(c.remaining, 'nouvelle date', 'nouvelles dates')} pour devenir Spécialiste`, detail: `${plural(c.value, 'date de pratique', 'dates de pratique')} sur 10.`, benefits: [`+${XP_RULES.perConsolidation} XP par date`, 'Accomplissement Spécialiste'], to: capsuleLink(t.id), effort: effortFor(c) })
    }
    if (c.id === 'casca-grossa' && !mySessions(i.sessions, i.me, i.today).some((s) => daysBetween(s.session_date, i.today) < 7 && s.session_date >= i.garra.weekStart)) {
      out.push({ key: 'cq-casca', goal: 'conquista', title: `Entraîne-toi cette semaine : ${c.value + 1} semaine${c.value + 1 > 1 ? 's' : ''} de suite vers Ténacité`, detail: `${c.value}/4 semaines consécutives.`, benefits: [`+${XP_RULES.perHour} pts / heure`, 'Accomplissement Ténacité'], to: '/planning', effort: c.remaining })
    }
  }

  // 3. Enrichir son jeu technique
  if (fresh) out.push({ key: `enrich-${fresh.id}`, goal: 'enrich', title: `Découvre ${fresh.name} pour enrichir ton jeu`, detail: 'Une technique jamais pratiquée de ta bibliothèque.', benefits: [`+${XP_RULES.perAcquired} pts une fois acquise`], to: capsuleLink(fresh.id), effort: 1 })

  // 4. Prochain statut martial
  if (i.status.next && i.status.missing.length) {
    const parts = i.status.missing.filter((c) => c.key !== 'xp' || i.status.missing.length === 1)
    const label = parts.map((c) => c.key === 'hours' ? plural(c.remaining, 'heure', 'heures') : c.key === 'techniques' ? plural(c.remaining, 'technique', 'techniques') : `${nf(c.remaining)} points d’expérience`).join(' et ')
    const techOnly = parts.length === 1 && parts[0].key === 'techniques'
    const effort = Math.max(...parts.map((c) => c.key === 'hours' ? c.remaining / PRACTICE_ASSUMPTION.hoursPerSession : c.key === 'xp' ? c.remaining / XP_RULES.perAcquired : c.remaining))
    out.push({ key: 'statut', goal: 'statut', title: `Encore ${label} pour devenir ${i.status.next.name}`, detail: `Prochain statut : ${i.status.next.name} (repère ${i.status.next.belt.toLowerCase()}).`,
      benefits: [`Statut ${i.status.next.name}`, ...(techOnly ? [`+${XP_RULES.perAcquired} pts par technique acquise`] : [])], to: techOnly && fresh ? capsuleLink(fresh.id) : '/progression', effort })
  }

  // Classement : objectif le plus accessible d'abord ; une même destination n'est proposée qu'une fois.
  const ranked = out.sort((a, b) => a.effort - b.effort || GOAL_ORDER.indexOf(a.goal) - GOAL_ORDER.indexOf(b.goal))
  const unique: Mission[] = []
  for (const m of ranked) {
    const same = unique.find((u) => u.to === m.to && m.to !== '/planning')
    if (same) { for (const b of m.benefits) if (!same.benefits.includes(b)) same.benefits.push(b) } else unique.push(m)
  }
  const picked: Mission[] = []
  for (const m of unique) if (picked.length < MAX && !picked.some((p) => p.goal === m.goal)) picked.push(m)
  for (const m of unique) if (picked.length < MAX && !picked.includes(m)) picked.push(m)
  return unique.filter((m) => picked.includes(m))
}
