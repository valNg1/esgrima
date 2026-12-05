export interface SeasonalTheme {
  name: 'rentrée' | 'hiver' | 'printemps' | 'été'
  base: { green: string; sand: string; blue: string; yellow: string }
  accent: string
}

const BASE = { green: '#0B5D3B', sand: '#F3EBDD', blue: '#1F4E9C', yellow: '#F2C230' }

export function seasonalTheme(today: string): SeasonalTheme {
  const m = Number(today.slice(5, 7))
  if (m >= 9 && m <= 10) return { name: 'rentrée', base: BASE, accent: '#1F4E9C' }
  if (m >= 11 || m <= 2) return { name: 'hiver', base: BASE, accent: '#2E6F8E' }
  if (m >= 3 && m <= 5) return { name: 'printemps', base: BASE, accent: '#2F8F5B' }
  return { name: 'été', base: BASE, accent: '#E0A21B' }
}
