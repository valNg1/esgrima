// Esgrima — Référentiel de progression martiale (Sprint GARRA, 06/12/2026 ; statuts revus le 07/12/2026).
import { RANKS } from './rank'
// Fichier UNIQUE de configuration : statuts, barème XP, Garra, Conquistas.
// Repères pédagogiques propres à Esgrima : ce ne sont PAS des équivalences officielles de grades.
// Le professeur reste seul responsable de l'attribution des ceintures. Aucun classement entre membres.

/** Barème validé (ARB-01, arbitrage DT du 07/12/2026). Création d'une technique et ajout d'une vidéo : 0 point. */
export const XP_RULES = {
  /** 1 heure d'entraînement personnel renseignée dans le Journal. */
  perHour: 10,
  /** Technique acquise (fiche + vidéo sur la fiche + efficacité ≥ 4/5), une seule fois par technique. */
  perAcquired: 100,
  /** Consolidation réussie (efficacité ≥ 4/5) d'une technique acquise, à une autre date. */
  perConsolidation: 10,
  /** Efficacité minimale pour l'acquisition et la consolidation. */
  minEfficacy: 4,
} as const

/** Date de bascule : mise en production du moteur ARB-01. Les points acquis avant restent acquis. */
export const SWITCH_DATE = '2026-12-07'
/** Instant réel de mise en production du moteur (Vercel, commit 9c9a061). Une donnée saisie après cet instant
 *  ne peut pas produire de points historiques, même antidatée. */
export const SWITCH_AT = '2026-12-07T18:07:35Z'
/** Ancien barème, appliqué uniquement aux pratiques datées avant la bascule (reprise historique). */
export const HISTORICAL_RULES = { perFirstPractice: 20, perConsolidation: 10 } as const

/** Hypothèse de référence du PO : 3 entraînements de 1 h 30 par semaine, 45 semaines par an. */
export const PRACTICE_ASSUMPTION = { sessionsPerWeek: 3, hoursPerSession: 1.5, weeksPerYear: 45 } as const
export const HOURS_PER_YEAR = PRACTICE_ASSUMPTION.sessionsPerWeek * PRACTICE_ASSUMPTION.hoursPerSession * PRACTICE_ASSUMPTION.weeksPerYear // 202,5 h

export interface FighterStatus {
  id: string
  name: string
  /** Repère JJB indicatif (pédagogique, non officiel). */
  belt: string
  /** Revue PO 07/12/2026 : plus de quota bloquant d'heures ni de techniques (toujours 0). */
  minHours: number
  minTechniques: number
  minXp: number
  avatar: string
  tagline: string
}

/** Revue PO 07/12/2026 (Lot A) : statut par capital de points uniquement — source unique `src/lib/rank.ts`. */
export const FIGHTER_STATUSES: FighterStatus[] = RANKS.map((r) => ({ id: r.id, name: r.name, belt: r.belt, minHours: 0, minTechniques: 0, minXp: r.minXp, avatar: r.id, tagline: r.tagline }))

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
