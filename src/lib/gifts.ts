import { isHttpUrl } from './resources'

export const GIFT_CATEGORIES = [
  { value: 'anecdote', label: 'Anecdote', emoji: '💬' },
  { value: 'definition', label: 'Définition', emoji: '📖' },
  { value: 'vocabulaire', label: 'Vocabulaire portugais', emoji: '🇧🇷' },
  { value: 'histoire', label: 'Histoire du JJB', emoji: '🏛' },
  { value: 'culture', label: 'Culture brésilienne', emoji: '🌴' },
  { value: 'arbitrage', label: 'Arbitrage', emoji: '⚖️' },
  { value: 'explication', label: 'Explication technique', emoji: '🥋' },
  { value: 'concept', label: 'Concept pédagogique', emoji: '💡' },
  { value: 'livre', label: 'Livre', emoji: '📚' },
  { value: 'video', label: 'Vidéo', emoji: '🎬' },
  { value: 'champion', label: 'Portrait de champion', emoji: '🏆' },
  { value: 'ressource', label: 'Ressource pédagogique', emoji: '🧰' },
  { value: 'exceptionnel', label: 'Cadeau exceptionnel', emoji: '✨' },
] as const

export type GiftCategory = (typeof GIFT_CATEGORIES)[number]['value']

export function categoryMeta(c: string) {
  return GIFT_CATEGORIES.find((x) => x.value === c) ?? { value: c, label: 'Découverte', emoji: '🎁' }
}

export type GiftEventKind = 'experience' | 'resource' | 'video_rating' | 'capsule' | 'session_rating' | 'import'

export function giftEventKey(kind: GiftEventKind, id: string): string {
  return `${kind}:${id}`
}

export const IMPORT_COLUMNS = ['external_key', 'category', 'title', 'teaser', 'body', 'media_url', 'source_label', 'source_url', 'tags', 'families', 'status'] as const

export interface GiftImportItem {
  external_key: string
  category: GiftCategory
  title: string
  teaser: string | null
  body: string
  media_url: string | null
  source_label: string | null
  source_url: string | null
  tags: string[]
  families: string[]
  status: 'brouillon' | 'valide'
}

export interface ImportError { line: number; message: string }

function parseCsv(text: string): Record<string, string>[] {
  const sep = (text.split('\n')[0].match(/;/g)?.length ?? 0) >= (text.split('\n')[0].match(/,/g)?.length ?? 0) ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === sep) { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); rows.push(row); row = []; cell = ''
    } else cell += ch
  }
  if (cell || row.length) { row.push(cell); rows.push(row) }
  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim()))
  const keys = header.map((h) => h.trim().toLowerCase())
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, (r[i] ?? '').trim()])))
}

const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : typeof v === 'string' && v ? v.split('|') : []).map((s) => s.trim()).filter(Boolean)
const opt = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)

export function parseGiftImport(text: string): { items: GiftImportItem[]; errors: ImportError[] } {
  if (!text.trim()) return { items: [], errors: [{ line: 0, message: 'Fichier vide.' }] }
  let raw: Record<string, unknown>[]
  const t = text.trim()
  if (t.startsWith('[') || t.startsWith('{')) {
    try {
      const parsed: unknown = JSON.parse(t)
      raw = (Array.isArray(parsed) ? parsed : [parsed]) as Record<string, unknown>[]
    } catch { return { items: [], errors: [{ line: 0, message: 'JSON invalide.' }] } }
  } else raw = parseCsv(t)

  const items: GiftImportItem[] = []
  const errors: ImportError[] = []
  const seen = new Set<string>()
  raw.forEach((r, i) => {
    const line = i + 1
    const errs: string[] = []
    const key = String(r.external_key ?? '').trim()
    const category = String(r.category ?? '').trim().toLowerCase()
    const title = String(r.title ?? '').trim()
    const body = String(r.body ?? '').trim()
    if (!/^[a-z0-9][a-z0-9-]{1,79}$/.test(key)) errs.push('clé external_key invalide (minuscules, chiffres, tirets)')
    if (!GIFT_CATEGORIES.some((c) => c.value === category)) errs.push(`catégorie inconnue « ${category} »`)
    if (!title) errs.push('titre manquant')
    if (!body) errs.push('body manquant')
    for (const f of ['media_url', 'source_url'] as const) if (opt(r[f]) && !isHttpUrl(String(r[f]).trim())) errs.push(`${f} doit être un lien http(s)`)
    const status = opt(r.status) ?? 'brouillon'
    if (status !== 'brouillon' && status !== 'valide') errs.push('status : brouillon ou valide')
    if (!errs.length && seen.has(key)) errs.push('external_key en double dans le fichier')
    if (errs.length) { errs.forEach((message) => errors.push({ line, message })); return }
    seen.add(key)
    items.push({
      external_key: key, category: category as GiftCategory, title, teaser: opt(r.teaser), body,
      media_url: opt(r.media_url), source_label: opt(r.source_label), source_url: opt(r.source_url),
      tags: list(r.tags), families: list(r.families), status: status as 'brouillon' | 'valide',
    })
  })
  return { items, errors }
}

export function importEventKey(createdIds: string[]): string | null {
  if (!createdIds.length) return null
  return giftEventKey('import', [...createdIds].sort()[0])
}

export function featureOfTheDay<T>(items: T[], day: string): T | null {
  if (!items.length) return null
  let h = 0
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return items[h % items.length]
}

export function interleaveByCategory<T extends { category: string }>(items: T[]): T[] {
  const groups = new Map<string, T[]>()
  for (const it of items) groups.set(it.category, [...(groups.get(it.category) ?? []), it])
  const lists = [...groups.values()]
  const out: T[] = []
  for (let i = 0; out.length < items.length; i++) for (const l of lists) if (l[i]) out.push(l[i])
  return out
}
