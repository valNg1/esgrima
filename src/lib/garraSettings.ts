// Réglages Garra du membre (objectifs, semaines de repos / vacances / blessure).
// Stockage local à l'appareil, sans migration (À valider : persistance serveur, cf. docs/ESG-sprint-garra.md).
import { GARRA_DEFAULT_GOALS, type GarraGoals } from './fighterConfig'
import { clampGoals } from './garra'

export interface GarraSettings { goals: GarraGoals; restWeeks: string[] }

const key = (userId: string) => `esg.garra.${userId}`
const defaults = (): GarraSettings => ({ goals: { ...GARRA_DEFAULT_GOALS }, restWeeks: [] })

export function loadGarraSettings(userId: string): GarraSettings {
  try {
    const raw = localStorage.getItem(key(userId))
    if (!raw) return defaults()
    const v = JSON.parse(raw) as Partial<GarraSettings>
    return {
      goals: v.goals ? clampGoals({ ...GARRA_DEFAULT_GOALS, ...v.goals }) : { ...GARRA_DEFAULT_GOALS },
      restWeeks: Array.isArray(v.restWeeks) ? v.restWeeks.filter((w): w is string => typeof w === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w)) : [],
    }
  } catch {
    return defaults()
  }
}

export function saveGarraSettings(userId: string, s: GarraSettings): void {
  try { localStorage.setItem(key(userId), JSON.stringify({ goals: clampGoals(s.goals), restWeeks: [...new Set(s.restWeeks)].sort() })) } catch { /* stockage indisponible : réglages non conservés */ }
}
