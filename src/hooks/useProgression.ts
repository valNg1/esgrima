import { rankOf } from '../lib/rank'
import { trainingRhythm } from '../lib/rhythm'
import { useRows } from './useRows'
import { useStaffIds } from './useStaffIds'
import { useGarraSettings } from './useGarraSettings'
import { useSession } from '../lib/session'
import { libraryTechniques } from '../lib/sharing'
import { todayIso } from '../lib/dates'
import { computeFighterXp, statusOf } from '../lib/fighterXp'
import { garraWeek } from '../lib/garra'
import { computeConquistas, nextConquista } from '../lib/conquistas'
import { buildMissions } from '../lib/fighterActions'
import type { Experience, Technique, TrainingSession } from '../types'

/** Progression du membre connecté : XP, statut, Garra, Conquistas et missions — calculés, jamais stockés. */
export function useProgression() {
  const { member } = useSession()
  const today = todayIso()
  const techniques = useRows<Technique>('techniques')
  const sessions = useRows<TrainingSession>('sessions', 'session_date', false)
  const experiences = useRows<Experience>('experiences')
  const staff = useStaffIds()
  const [settings, setSettings] = useGarraSettings(member?.user_id)
  const me = member?.user_id ?? ''
  const myTech = libraryTechniques(techniques.rows, me, staff)
  const base = { sessions: sessions.rows, experiences: experiences.rows, techniques: myTech, me, today }
  const xp = computeFighterXp(base)
  const status = statusOf(xp)
  const rest = settings.restWeeks.includes(garraWeek({ ...base, goals: settings.goals, rest: false }).weekStart)
  const garra = garraWeek({ ...base, goals: settings.goals, rest })
  const conquistas = computeConquistas({ ...base, restWeeks: settings.restWeeks })
  const missions = buildMissions({ ...base, xp, status, garra, conquistas })
  const loading = techniques.loading || sessions.loading || experiences.loading
  const rank = rankOf(xp.total)
  const rhythm = trainingRhythm(base)
  return { member, today, library: myTech, xp, status, rank, rhythm, garra, conquistas, next: nextConquista(conquistas), missions, settings, setSettings, loading }
}
