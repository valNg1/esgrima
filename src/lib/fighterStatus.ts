export const STATUS_LEVELS = [
  { id: 'contender', name: 'Contender', hours: 0, stripes: 0 },
  { id: 'prospect', name: 'Prospect', hours: 100, stripes: 2 },
  { id: 'prelim', name: 'Prelim', hours: 450, stripes: 6 },
  { id: 'main-card', name: 'Main Card', hours: 1000, stripes: 12 },
  { id: 'top-contender', name: 'Top Contender', hours: 1700, stripes: 20 },
  { id: 'champion', name: 'Champion', hours: 2500, stripes: 30 },
] as const

export function fighterStatus(personalMinutes: number, stripes: number) {
  const idx = STATUS_LEVELS.findLastIndex(level => personalMinutes >= level.hours * 60 && stripes >= level.stripes)
  const current = STATUS_LEVELS[Math.max(0, idx)]
  const next = STATUS_LEVELS[Math.max(0, idx) + 1]
  return { current, next, remainingHours: next ? Math.max(0, next.hours - personalMinutes / 60) : 0,
    remainingStripes: next ? Math.max(0, next.stripes - stripes) : 0 }
}
