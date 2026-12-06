// ESGRIMA — Fighter XP & statuts du Fighting Club (Sprint Fighter Identity).
// Configuration centralisée, à valider par le PO. Statuts propres à ESGRIMA : indépendants des grades officiels de JJB,
// ils ne certifient aucune maîtrise et ne servent pas à classer les membres entre eux.

/** Barème XP (ordre de mission DT). */
export const XP_RULES = {
  /** 1 heure d'entraînement personnel renseignée dans le Journal. */
  perHour: 10,
  /** Capsule technique pratiquée et évaluée par le membre (une seule fois par capsule). */
  perCapsule: 20,
  /** Technique reconsolidée lors d'une nouvelle date de pratique (une fois par date et par capsule). */
  perConsolidation: 10,
} as const

export interface FighterStatus {
  id: string
  name: string
  /** Seuil de XP total (ordre de mission). */
  minXp: number
  /** Seuils complémentaires proposés : XP d'entraînement (heures) et XP techniques (capsules + consolidations). */
  minTraining: number
  minTechnical: number
  /** Médaillon réutilisé depuis les avatars ESGRIMA. */
  avatar: 'rookie' | 'practitioner' | 'fighter' | 'warrior' | 'gladiator' | 'mastermind'
  tagline: string
}

export const FIGHTER_STATUSES: FighterStatus[] = [
  { id: 'rookie', name: 'Rookie', minXp: 0, minTraining: 0, minTechnical: 0, avatar: 'rookie', tagline: 'Bienvenue sur le tatami. Chaque séance compte.' },
  { id: 'practitioner', name: 'Practitioner', minXp: 100, minTraining: 0, minTechnical: 0, avatar: 'practitioner', tagline: 'L’habitude s’installe. Tu fais partie du club.' },
  { id: 'fighter', name: 'Fighter', minXp: 300, minTraining: 100, minTechnical: 60, avatar: 'fighter', tagline: 'Présent sur le tatami, curieux de technique.' },
  { id: 'warrior', name: 'Warrior', minXp: 750, minTraining: 250, minTechnical: 200, avatar: 'warrior', tagline: 'Volume solide et bagage qui s’étoffe.' },
  { id: 'elite', name: 'Elite Fighter', minXp: 1500, minTraining: 500, minTechnical: 450, avatar: 'gladiator', tagline: 'Un pilier du club, à l’entraînement comme en technique.' },
  { id: 'mastermind', name: 'Mastermind', minXp: 3000, minTraining: 1000, minTechnical: 900, avatar: 'mastermind', tagline: 'Des centaines d’heures et un jeu construit capsule après capsule.' },
]
