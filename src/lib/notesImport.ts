import type { TechniqueDraft } from '../types'
import { normalizeText } from './text'

const UNCERTAIN = [/\?/, /je crois/i, /peut[- ]?[eê]tre/i, /[àa] v[ée]rifier/i, /pas s[uû]re?/i, /je ne sais plus/i, /\bvague\b/i, /\bincertain/i]

const CATEGORY_RULES: [RegExp, string][] = [
  [/\b(armbar|juji|cle|kimura|americana|omoplata|triangle|etranglement|strangle|choke|guillotine|darce|anaconda|ezekiel|heel hook|kneebar|leglock|toe hold|soumission|rear naked|mata leao)\b/, 'Soumission'],
  [/\b(passage|pass|toreando|leg drag|smash|knee cut|knee slice|over under|stack)\b/, 'Passage de garde'],
  [/\b(balayage|sweep|renversement|berimbolo)\b/, 'Renversement'],
  [/\b(sortie|escape|defense|survie)\b/, 'Sortie / défense'],
  [/\b(takedown|double leg|single leg|projection|amenee|o soto|uchi mata|seoi|snap down)\b/, 'Projection / amenée au sol'],
  [/\b(prise de dos|back take|dos|seatbelt|crochets)\b/, 'Prise de dos'],
  [/\b(garde|guard|de la riva|spider|lasso|butterfly|x guard|worm)\b/, 'Garde'],
  [/\b(montee|mount|side control|100 ?kg|knee on belly|controle|north south)\b/, 'Contrôle'],
]

const POSITION_RULES: [RegExp, string][] = [
  [/\bdemi garde|half guard\b/, 'Demi-garde'],
  [/\bgarde fermee|closed guard\b/, 'Garde fermée'],
  [/\bbutterfly|papillon\b/, 'Garde papillon'],
  [/\bde la riva\b/, 'De la Riva'],
  [/\bspider|araignee\b/, 'Garde araignée'],
  [/\bmontee|mount\b/, 'Montée'],
  [/\bside control|100 ?kg|controle lateral\b/, 'Contrôle latéral'],
  [/\bdos|back\b/, 'Dos'],
  [/\bdebout|standing\b/, 'Debout'],
]

export function detectUncertainty(text: string): boolean {
  return UNCERTAIN.some((r) => r.test(text))
}

export function inferCategory(text: string): string | null {
  const n = normalizeText(text)
  return CATEGORY_RULES.find(([r]) => r.test(n))?.[1] ?? null
}

export function inferPosition(text: string): string | null {
  const n = normalizeText(text)
  return POSITION_RULES.find(([r]) => r.test(n))?.[1] ?? null
}

const BLOCK_START = /^\s*(#{1,6}\s+|[-*•]\s+|\d+[.)]\s+)/

function splitBlocks(raw: string): string[] {
  const blocks: string[][] = []
  let current: string[] = []
  const flush = () => {
    if (current.some((l) => l.trim())) blocks.push(current)
    current = []
  }
  for (const line of raw.replace(/\r\n/g, '\n').split('\n')) {
    if (!line.trim()) {
      flush()
      continue
    }
    if (BLOCK_START.test(line) && current.length > 0) flush()
    current.push(line)
  }
  flush()
  return blocks.map((b) => b.join('\n'))
}

function cleanTitle(line: string): string {
  return line.replace(BLOCK_START, '').replace(/\s+/g, ' ').trim()
}

export function parseTrainingNotes(raw: string): TechniqueDraft[] {
  if (!raw.trim()) return []
  return splitBlocks(raw).map((block) => {
    const lines = block.split('\n')
    const title = cleanTitle(lines[0])
    const name = title.length > 80 ? `${title.slice(0, 77)}...` : title
    const rest = lines.slice(1).join('\n').trim()
    const category = inferCategory(block)
    const position = inferPosition(block)
    const reasons: string[] = []
    if (detectUncertainty(block)) reasons.push('La note originale exprime un doute')
    if (!category) reasons.push('Catégorie non déduite de la note')
    return {
      name,
      original_note: block,
      steps: rest || null,
      category,
      position_start: position,
      uncertain: reasons.length > 0,
      uncertainty_note: reasons.length ? `${reasons.join(' ; ')} — à valider par le PO.` : null,
      tags: ['import-notes'],
    }
  })
}
