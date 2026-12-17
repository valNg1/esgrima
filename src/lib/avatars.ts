import { STATUS_LEVELS } from './fighterStatus'

/* ESG-0096 — lot DT de 42 portraits (7 morphotypes × 6 statuts). Aucune règle de progression n'est modifiée :
   le portrait affiché suit uniquement le statut Fighter réel calculé ailleurs (fighterStatus). */
export const MORPHOTYPES = [
  { id: 'M1', label: 'M1' }, { id: 'M2', label: 'M2' }, { id: 'M3', label: 'M3' }, { id: 'M4', label: 'M4' },
  { id: 'F1', label: 'F1' }, { id: 'F2', label: 'F2' }, { id: 'F3', label: 'F3' },
] as const
export type Morphotype = (typeof MORPHOTYPES)[number]['id']
export const STATUS_KEYS = ['contender', 'prospect', 'prelim', 'maincard', 'topcontender', 'champion'] as const
export type StatusKey = (typeof STATUS_KEYS)[number]

export function isMorphotype(value: unknown): value is Morphotype {
  return typeof value === 'string' && MORPHOTYPES.some((m) => m.id === value)
}

export function statusKeyAt(index: number): StatusKey {
  const last = Math.min(STATUS_LEVELS.length, STATUS_KEYS.length) - 1
  return STATUS_KEYS[Math.max(0, Math.min(last, index))]
}

export function avatarFile(morphotype: Morphotype, status: StatusKey): string {
  return `${morphotype.toLowerCase()}-${status}.webp`
}

export function avatarUrl(morphotype: unknown, status: string, base?: string, supabaseUrl?: string): string | null {
  if (!isMorphotype(morphotype) || !(STATUS_KEYS as readonly string[]).includes(status)) return null
  const configured = base ?? (import.meta.env.VITE_AVATAR_BASE_URL as string | undefined)
  const supabase = supabaseUrl ?? (import.meta.env.VITE_SUPABASE_URL as string | undefined)
  const root = (configured?.trim() || (supabase ? `${supabase.replace(/\/$/, '')}/storage/v1/object/public/esg-avatars` : '/avatars')).replace(/\/$/, '')
  return `${root}/${avatarFile(morphotype, status as StatusKey)}`
}

export const statusNameAt = (index: number): string => STATUS_LEVELS[Math.max(0, Math.min(STATUS_LEVELS.length - 1, index))].name
