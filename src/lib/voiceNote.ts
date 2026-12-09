import { addDays } from './dates'
import { normalizeText } from './text'
import type { AxisKey } from './evaluation'

/* ESG-0060 — Analyse locale d'une note de séance dictée (aucun service distant, aucune IA payante).
   Tout résultat reste une proposition : rien n'est enregistré sans confirmation du pratiquant. */
type Known = { id: string; name: string }
type Notes = { technique_id: string; ease?: number | null; efficacy?: number | null; experience?: number | null }

export interface RatingChange { techniqueId: string; techniqueName: string; from: number | null; to: number; axis: AxisKey; axisSource: 'dit' | 'note actuelle' | 'par défaut'; quote: string }
export interface VoiceNoteProposal {
  transcript: string; date: string; durationMin: number | null; intensity: number | null; rating: number | null
  techniques: Known[]; ratingChanges: RatingChange[]; newTechniques: string[]; highlights: string[]; unmatched: string[]
}

const STOP = new Set(['passage', 'pass', 'passing', 'de', 'du', 'des', 'le', 'la', 'les', 'l', 'd', 'depuis', 'vers', 'et', 'en', 'a', 'au', 'aux',
  'sur', 'avec', 'un', 'une', 'technique', 'no', 'gi', 'nogi'])
const words = (s: string) => normalizeText(s).split(' ').filter(Boolean)
const keyTokens = (name: string) => words(name).filter((w) => !STOP.has(w))

/** Position de la plus petite fenêtre contenant tous les mots-clés, si elle est assez resserrée. */
function findIn(tokens: string[], keys: string[]): number | null {
  if (!keys.length) return null
  let best: number | null = null
  tokens.forEach((token, start) => {
    if (!keys.includes(token)) return
    const seen = new Set<string>()
    for (let i = start; i < tokens.length && i <= start + keys.length + 3; i++) {
      if (keys.includes(tokens[i])) seen.add(tokens[i])
      if (seen.size === new Set(keys).size) { if (best == null) best = start; return }
    }
  })
  return best
}

function matchTechniques<T extends Known>(text: string, techniques: T[]) {
  const tokens = words(text)
  return techniques.map((t) => ({ t, at: findIn(tokens, keyTokens(t.name)) }))
    .filter((x): x is { t: T; at: number } => x.at != null).sort((a, b) => a.at - b.at).map((x) => x.t)
}

const NUMBERS: Record<string, number> = { une: 1, un: 1, deux: 2, trois: 3, quatre: 4 }
function duration(n: string): number | null {
  const h = n.match(/\b(\d{1,2})\s*h(?:eures?)?\s*(\d{1,2})?\b/)
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0)
  const m = n.match(/\b(\d{2,3})\s*min(?:utes?)?\b/)
  if (m) return Number(m[1])
  const w = n.match(/\b(une|un|deux|trois|quatre)\s+heures?(?:\s+et\s+(demie|quart))?\b/)
  if (w) return NUMBERS[w[1]] * 60 + (w[2] === 'demie' ? 30 : w[2] === 'quart' ? 15 : 0)
  return null
}

function intensity(n: string): number | null {
  if (/\b(super|tres|hyper|ultra)\s+intense\b/.test(n)) return 5
  if (/\bintense\b/.test(n)) return 4
  if (/\b(tranquille|leger|legere|cool|calme|light)\b/.test(n)) return 2
  return null
}

const AXIS_WORDS: [AxisKey, RegExp][] = [['experience', /\bexperience\b/], ['ease', /\b(facilite|facile)\b/], ['efficacy', /\b(efficacite|efficace)\b/]]
const axisIn = (n: string) => AXIS_WORDS.find(([, re]) => re.test(n))?.[0] ?? null
const stripAxis = (n: string) => n.replace(/\b(en|pour|sur)\s+(l\s+)?(experience|facilite|efficacite)\b.*$/, '').trim()
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function parseVoiceNote<T extends Known>(transcript: string, techniques: T[], notes: Notes[], today: string): VoiceNoteProposal {
  const n = normalizeText(transcript)
  const sentences = transcript.split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean)
  const normalized = sentences.map(normalizeText)
  const current = new Map(notes.map((a) => [a.technique_id, a]))

  const ratingChanges: RatingChange[] = []
  const unmatched: string[] = []
  normalized.forEach((s, i) => {
    let from: number | null = null, to: number, target: string
    const a = s.match(/\b(?:retrograde|baisse|descend|monte|remonte|augmente|passe|change|mets?)\w*\s+(?:mon|ma|la|le)?\s*(?:score|note)\s+de\s+(\d)\s+a\s+(\d)\s+(?:sur|pour|en)\s+(.+)$/)
    const b = a ? null : s.match(/\b(?:passe|mets?|note)\w*\s+(?:le|la|les|l|mon|ma)?\s*(.+?)\s+a\s+(\d)\b/)
    if (a) { from = Number(a[1]); to = Number(a[2]); target = a[3] }
    else if (b) { to = Number(b[2]); target = b[1] }
    else return
    if (to < 1 || to > 5 || (from != null && (from < 1 || from > 5))) return
    const fragment = stripAxis(target)
    const technique = matchTechniques(fragment, techniques)[0]
    if (!technique) { unmatched.push(fragment); return }
    const said = axisIn(s) ?? normalized.slice(Math.max(0, i - 3), i).reverse().map(axisIn).find(Boolean) ?? null
    const byValue = from == null ? null : (['efficacy', 'ease', 'experience'] as AxisKey[]).find((k) => current.get(technique.id)?.[k] === from) ?? null
    ratingChanges.push({ techniqueId: technique.id, techniqueName: technique.name, from, to: to!, quote: sentences[i],
      axis: said ?? byValue ?? 'efficacy', axisSource: said ? 'dit' : byValue ? 'note actuelle' : 'par défaut' })
  })

  const newTechniques: string[] = []
  for (const m of transcript.matchAll(/(?:qu['’]on appelle|qu['’]on nomme|s['’]appelle|appel[ée]e?s?)\s+([^.,;!?]+?)(?:\s*,\s*non\s*,\s*([^.,;!?]+))?\s*(?=[.,;!?]|$)/gi)) {
    const name = capitalize((m[2] ?? m[1]).trim().toLowerCase())
    if (!name || matchTechniques(name, techniques).length || newTechniques.some((x) => normalizeText(x) === normalizeText(name))) continue
    newTechniques.push(name)
  }

  const highlights = sentences.flatMap((s) => {
    const m = s.match(/positi(?:f|fs|ve|ves)\b[^,]*,\s*(?:c['’]est\s+)?(.+?)[.!]?$/i)
    return m ? [m[1].trim()] : []
  })

  const ratings = [...n.matchAll(/\b(\d+)\s+sur\s+5\b/g)].map((m) => Number(m[1]))
  const rating = ratings.length ? ratings[ratings.length - 1] : null
  const changed = new Set(ratingChanges.map((c) => c.techniqueId))

  return {
    transcript, date: /\bhier\b/.test(n) ? addDays(today, -1) : today,
    durationMin: duration(n), intensity: intensity(n), rating: rating != null && rating >= 1 && rating <= 5 ? rating : null,
    techniques: [...matchTechniques(transcript, techniques), ...techniques.filter((t) => changed.has(t.id))].filter((t, i, all) => all.findIndex((x) => x.id === t.id) === i),
    ratingChanges, newTechniques, highlights, unmatched,
  }
}
