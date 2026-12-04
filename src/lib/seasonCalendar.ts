import type { Technique } from '../types'
import { defaultSeasonDates } from './season'

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre']
const SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']

export interface CalendarBox {
  number: number
  technique: Technique
  dayLabel: string | null
  isToday: boolean
}

export interface CalendarMonth {
  key: string
  label: string
  boxes: CalendarBox[]
}

export interface SeasonCalendar {
  label: string
  months: CalendarMonth[]
  undated: CalendarBox[]
  ordered: CalendarBox[]
  total: number
}

function dayLabel(iso: string | null): string | null {
  if (!iso) return null
  const [, m, d] = iso.split('-').map(Number)
  return `${d} ${SHORT[m - 1]}`
}

function monthKeys(from: string, to: string): string[] {
  const keys: string[] = []
  let [y, m] = from.split('-').map(Number)
  const [ty, tm] = to.split('-').map(Number)
  while (y < ty || (y === ty && m <= tm)) {
    keys.push(`${y}-${String(m).padStart(2, '0')}`)
    m++
    if (m > 12) { m = 1; y++ }
  }
  return keys
}

export function buildSeasonCalendar(techniques: Technique[], today: string): SeasonCalendar {
  const season = defaultSeasonDates(today)
  const inSeason = (t: Technique) => !!t.learned_on && t.learned_on >= season.start_date && t.learned_on <= season.end_date
  const byCode = (a: Technique, b: Technique) => (a.code ?? a.name).localeCompare(b.code ?? b.name)
  const undatedT = techniques.filter((t) => !inSeason(t)).sort((a, b) => (a.learned_on ?? '').localeCompare(b.learned_on ?? '') || byCode(a, b))
  const datedT = techniques.filter(inSeason).sort((a, b) => a.learned_on!.localeCompare(b.learned_on!) || byCode(a, b))
  const ordered: CalendarBox[] = [...undatedT, ...datedT].map((t, i) => ({
    number: i + 1,
    technique: t,
    dayLabel: dayLabel(t.learned_on),
    isToday: t.learned_on === today,
  }))
  const lastDated = datedT.at(-1)?.learned_on
  const end = lastDated && lastDated > today ? lastDated : today
  const months = monthKeys(season.start_date.slice(0, 7), (end > season.end_date ? season.end_date : end).slice(0, 7)).map((key) => {
    const [y, m] = key.split('-').map(Number)
    return { key, label: `${MONTHS[m - 1]} ${y}`, boxes: ordered.filter((b) => inSeason(b.technique) && b.technique.learned_on!.startsWith(key)) }
  })
  return { label: season.label, months, undated: ordered.slice(0, undatedT.length), ordered, total: ordered.length }
}

const PALETTE: Record<string, string> = {
  'Combat debout': '#B45309',
  Gardes: '#1F4FD8',
  'Passages de garde': '#7C3AED',
  Renversements: '#0F766E',
  'Contrôles et immobilisations': '#475569',
  Transitions: '#0891B2',
  'Prises du dos': '#BE185D',
  'Évasions et défenses': '#15803D',
  Soumissions: '#B91C1C',
  Drills: '#A16207',
}

export function familyColor(family: string | null): string {
  return (family && PALETTE[family]) || '#A8A29E'
}
