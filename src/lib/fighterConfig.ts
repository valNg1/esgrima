// ESGRIMA — Référentiel de progression martiale (Sprint GARRA, 06/12/2026).
// Fichier UNIQUE de configuration : statuts, barème XP, Garra, Conquistas.
// Repères pédagogiques propres à ESGRIMA : ce ne sont PAS des équivalences officielles de grades.
// Le professeur reste seul responsable de l'attribution des ceintures. Aucun classement entre membres.

/** Barème XP (inchangé depuis Fighter Identity). */
export const XP_RULES = {
  /** 1 heure d'entraînement personnel renseignée dans le Journal. */
  perHour: 10,
  /** Première pratique d'une technique (une seule fois par technique). */
  perCapsule: 20,
  /** Consolidation : pratique d'une technique déjà pratiquée, à une nouvelle date. */
  perConsolidation: 10,
} as const

/** Hypothèse de référence du PO : 3 entraînements de 1 h 30 par semaine, 45 semaines par an. */
export const PRACTICE_ASSUMPTION = { sessionsPerWeek: 3, hoursPerSession: 1.5, weeksPerYear: 45 } as const
export const HOURS_PER_YEAR = PRACTICE_ASSUMPTION.sessionsPerWeek * PRACTICE_ASSUMPTION.hoursPerSession * PRACTICE_ASSUMPTION.weeksPerYear // 202,5 h

export interface FighterStatus {
  id: string
  name: string
  /** Repère JJB indicatif (pédagogique, non officiel). */
  belt: string
  minHours: number
  minTechniques: number
  minXp: number
  avatar: 'rookie' | 'practitioner' | 'fighter' | 'warrior' | 'gladiator' | 'mastermind'
  tagline: string
}

/** Les trois conditions sont exigées conjointement pour débloquer un statut. */
export const FIGHTER_STATUSES: FighterStatus[] = [
  { id: 'rookie', name: 'Rookie', belt: 'Blanche débutant', minHours: 0, minTechniques: 0, minXp: 0, avatar: 'rookie', tagline: 'Bienvenue sur le tatami. Chaque entraînement compte.' },
  { id: 'practitioner', name: 'Practitioner', belt: 'Blanche confirmé', minHours: 100, minTechniques: 10, minXp: 1200, avatar: 'practitioner', tagline: 'L’habitude est là. Tu fais partie du Fighting Club.' },
  { id: 'fighter', name: 'Fighter', belt: 'Bleue', minHours: 450, minTechniques: 30, minXp: 5100, avatar: 'fighter', tagline: 'Un jeu qui se construit, des rounds qui s’enchaînent.' },
  { id: 'warrior', name: 'Warrior', belt: 'Violette', minHours: 1000, minTechniques: 60, minXp: 11200, avatar: 'warrior', tagline: 'Des années de tatami et un répertoire qui s’affirme.' },
  { id: 'elite', name: 'Elite Fighter', belt: 'Marron', minHours: 1700, minTechniques: 100, minXp: 19000, avatar: 'gladiator', tagline: 'Un pilier du club, au service du jeu de tous.' },
  { id: 'mastermind', name: 'Mastermind', belt: 'Noire', minHours: 2500, minTechniques: 150, minXp: 28000, avatar: 'mastermind', tagline: 'Une vie de tatami. Le jeu devient un art.' },
]

/** Garra : challenge hebdomadaire. Objectif initial du PO ; ajustable par chaque membre. */
export interface GarraGoals { sessions: number; newTechniques: number; consolidations: number }
export const GARRA_DEFAULT_GOALS: GarraGoals = { sessions: 2, newTechniques: 1, consolidations: 1 }
export const GARRA_LIMITS: Record<keyof GarraGoals, { min: number; max: number; label: string; one: string; many: string }> = {
  sessions: { min: 0, max: 7, label: 'Entraînements', one: 'entraînement', many: 'entraînements' },
  newTechniques: { min: 0, max: 5, label: 'Nouvelles techniques', one: 'nouvelle technique', many: 'nouvelles techniques' },
  consolidations: { min: 0, max: 5, label: 'Consolidations', one: 'consolidation', many: 'consolidations' },
}

/** Conquistas (« Mes accomplissements ») : distinctions sans bonus XP. Sprint 1 UX 2.0 : noms affichés en français (identifiants inchangés, à valider PO). */
export type ConquistaId = 'casca-grossa' | 'cem-horas' | 'arsenal' | 'especialista' | 'a-volta' | 'centuriao'
export interface ConquistaDef { id: ConquistaId; name: string; meaning: string; condition: string; target: number; unit: string }
export const CONQUISTAS: ConquistaDef[] = [
  { id: 'casca-grossa', name: 'Ténacité', meaning: 'La régularité dans la durée', condition: '4 semaines consécutives avec au moins un entraînement', target: 4, unit: 'semaines' },
  { id: 'cem-horas', name: 'Cent heures', meaning: 'Le volume d’entraînement', condition: '100 heures d’entraînement personnel cumulées', target: 100, unit: 'heures' },
  { id: 'arsenal', name: 'Arsenal', meaning: 'La diversité technique', condition: '25 techniques distinctes pratiquées', target: 25, unit: 'techniques' },
  { id: 'especialista', name: 'Spécialiste', meaning: 'La spécialisation', condition: '10 dates de pratique d’une même technique', target: 10, unit: 'dates' },
  { id: 'a-volta', name: 'Le retour', meaning: 'La reprise après une pause', condition: 'Reprendre l’entraînement après au moins 30 jours d’interruption', target: 1, unit: 'reprise' },
  { id: 'centuriao', name: 'Centurion', meaning: 'L’expérience', condition: '100 séances réalisées', target: 100, unit: 'séances' },
]
/** Nombre minimal de jours SANS séance pour qu'une reprise compte comme « A Volta ». */
export const A_VOLTA_GAP_DAYS = 30
