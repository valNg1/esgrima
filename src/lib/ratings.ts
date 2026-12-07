import type { Experience, ExperienceFeeling } from '../types'
import { feeling } from './experiences'

export const STAR_LABELS = ['Très difficile', 'Difficile', 'Mitigé', 'Réussi', 'Excellent']
/** ARB-01 : trois notes indépendantes. */
export const EFFICACY_LABELS = ['Inefficace', 'Peu efficace', 'Moyennement efficace', 'Efficace', 'Très efficace'] as const
export const DIFFICULTY_LABELS = ['Très facile', 'Facile', 'Moyenne', 'Difficile', 'Très difficile'] as const
export const PREFERENCE_LABELS = ['Pas pour moi', 'Peu', 'Neutre', 'J’aime', 'Ma préférée'] as const

export function feelingFromRating(r: number): ExperienceFeeling {
  return r <= 2 ? 'difficulte' : r === 3 ? 'partiel' : 'reussi'
}

export type ExperienceDisplay = { kind: 'stars'; stars: number; label: string } | { kind: 'legacy'; label: string; symbol: string }

export function experienceDisplay(e: Experience): ExperienceDisplay {
  if (e.efficacy && e.efficacy >= 1 && e.efficacy <= 5) return { kind: 'stars', stars: e.efficacy, label: `Efficacité : ${EFFICACY_LABELS[e.efficacy - 1].toLowerCase()}` }
  if (e.rating && e.rating >= 1 && e.rating <= 5) return { kind: 'stars', stars: e.rating, label: STAR_LABELS[e.rating - 1] }
  const f = feeling(e.feeling)
  return { kind: 'legacy', label: f.label, symbol: f.symbol }
}
