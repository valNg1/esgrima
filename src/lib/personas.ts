// ESGRIMA — Personas (Sprint UX, 06/12/2026).
// Niveaux propres à ESGRIMA : ils ne correspondent PAS aux ceintures officielles du JJB,
// ne certifient aucune maîtrise et ne servent jamais à classer les élèves entre eux.
// Seuils ajustables par le PO : modifier uniquement les valeurs `min` ci-dessous.

export type PersonaTone = 'ember' | 'bronze' | 'gold' | 'crimson' | 'laurel' | 'jade' | 'steel' | 'sapphire' | 'onyx' | 'royal'

export interface PersonaLevel {
  id: string
  name: string
  min: number
  description: string
  tone: PersonaTone
}

/** Intensité de pratique — heures personnelles par semaine (seuil bas inclus). */
export const INTENSITY_LEVELS: PersonaLevel[] = [
  { id: 'rookie', name: 'Rookie', min: 0, tone: 'ember', description: 'Tu poses les bases. Chaque passage sur le tatami construit l’habitude.' },
  { id: 'practitioner', name: 'Practitioner', min: 2, tone: 'bronze', description: 'Un rythme régulier s’installe : la technique commence à rentrer.' },
  { id: 'fighter', name: 'Fighter', min: 4, tone: 'gold', description: 'Présent, engagé, tu enchaînes les rounds avec intention.' },
  { id: 'warrior', name: 'Warrior', min: 6, tone: 'crimson', description: 'Un volume de pratique solide. Pense à la récupération autant qu’à l’effort.' },
  { id: 'gladiator', name: 'Gladiator', min: 8, tone: 'laurel', description: 'Le tatami est ta deuxième maison. Écoute ton corps : le repos fait partie de l’entraînement.' },
]

/** Bagage technique — capsules distinctes explorées et évaluées par le pratiquant. */
export const TECHNIQUE_LEVELS: PersonaLevel[] = [
  { id: 'explorer', name: 'Explorer', min: 0, tone: 'jade', description: 'Tu ouvres les premières capsules et découvres le jeu.' },
  { id: 'technician', name: 'Technician', min: 10, tone: 'steel', description: 'Une première boîte à outils : positions, sorties, finalisations.' },
  { id: 'strategist', name: 'Strategist', min: 25, tone: 'sapphire', description: 'Tu relies les techniques entre elles et commences à construire ton jeu.' },
  { id: 'architect', name: 'Architect', min: 50, tone: 'onyx', description: 'Un répertoire large, organisé en systèmes et en enchaînements.' },
  { id: 'mastermind', name: 'Mastermind', min: 100, tone: 'royal', description: 'Une bibliothèque personnelle impressionnante, explorée capsule après capsule.' },
]

export const PERSONA_CONFIG = {
  /** Fenêtre de la moyenne d’intensité (semaines, semaine en cours incluse). */
  averageWindowWeeks: 4,
  /** Nombre minimal de semaines renseignées pour afficher une moyenne et un persona. */
  minWeeksForAverage: 2,
  /** Dernière note (étoiles) considérée comme « évaluée positivement ». */
  positiveFromStars: 4,
}

export interface LevelProgress {
  level: PersonaLevel
  next: PersonaLevel | null
  progress: number
  remaining: number
}

export function levelFor(levels: PersonaLevel[], value: number): LevelProgress {
  const sorted = [...levels].sort((a, b) => a.min - b.min)
  let i = 0
  for (let k = 0; k < sorted.length; k++) if (value >= sorted[k].min) i = k
  const level = sorted[i]
  const next = sorted[i + 1] ?? null
  if (!next) return { level, next: null, progress: 1, remaining: 0 }
  const span = next.min - level.min
  const progress = span > 0 ? Math.min(1, Math.max(0, (value - level.min) / span)) : 1
  return { level, next, progress, remaining: Math.round((next.min - value) * 10) / 10 }
}
