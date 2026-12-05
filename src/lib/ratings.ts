import type { Experience, ExperienceFeeling } from '../types'
import { feeling } from './experiences'

export const STAR_LABELS = ['Très difficile', 'Difficile', 'Mitigé', 'Réussi', 'Excellent']

export function feelingFromRating(r: number): ExperienceFeeling {
  return r <= 2 ? 'difficulte' : r === 3 ? 'partiel' : 'reussi'
}

export type ExperienceDisplay = { kind: 'stars'; stars: number; label: string } | { kind: 'legacy'; label: string; symbol: string }

export function experienceDisplay(e: Experience): ExperienceDisplay {
  if (e.rating && e.rating >= 1 && e.rating <= 5) return { kind: 'stars', stars: e.rating, label: STAR_LABELS[e.rating - 1] }
  const f = feeling(e.feeling)
  return { kind: 'legacy', label: f.label, symbol: f.symbol }
}
