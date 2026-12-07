import type { Technique } from '../types'
import { addDays } from './dates'
import { weekKey } from './journal'
import { defaultSeasonDates } from './season'

const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const dm = (iso: string) => `${Number(iso.slice(8, 10))} ${SHORT[Number(iso.slice(5, 7)) - 1]}`

export function isoWeek(iso: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  const day = (date.getUTCDay() + 6) % 7
  date.setUTCDate(date.getUTCDate() - day + 3)
  const firstThursday = new Date(Date.UTC(date.getUTCFullYear(), 0, 4))
  return 1 + Math.round(((date.getTime() - firstThursday.getTime()) / 86_400_000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7)
}

export const HISTORIC_IMPORT_TAG = 'esg-0002'

/** Tag des capsules créées par import Excel (ESG-0038) : leur date d'apprentissage fait foi. */
export const EXCEL_IMPORT_TAG = 'import-excel'

export function capsuleDate(t: Technique): string {
  if ((t.tags.includes(HISTORIC_IMPORT_TAG) || t.tags.includes(EXCEL_IMPORT_TAG)) && t.learned_on) return t.learned_on
  return t.created_at.slice(0, 10)
}

export interface WeekRow {
  weekStart: string
  label: string
  period: string
  hours: number | null
  capsules: number
  ratio: number
}

export function buildWeeklyActivity(i: { today: string; volumes: { week_start: string; hours: number }[]; techniques: Technique[] }): WeekRow[] {
  const first = weekKey(defaultSeasonDates(i.today).start_date)
  const current = weekKey(i.today)
  const hours = new Map(i.volumes.map((v) => [v.week_start, Number(v.hours)]))
  const caps = new Map<string, number>()
  for (const t of i.techniques) {
    const w = weekKey(capsuleDate(t))
    caps.set(w, (caps.get(w) ?? 0) + 1)
  }
  const weeks: string[] = []
  for (let w = current; w >= first; w = addDays(w, -7)) weeks.push(w)
  const max = Math.max(0, ...weeks.map((w) => hours.get(w) ?? 0))
  return weeks.map((w) => {
    const h = hours.has(w) ? hours.get(w)! : null
    return { weekStart: w, label: `S${isoWeek(w)}`, period: `${dm(w)} – ${dm(addDays(w, 6))}`, hours: h, capsules: caps.get(w) ?? 0, ratio: max > 0 && h ? h / max : 0 }
  })
}
