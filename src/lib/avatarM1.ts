/* ESG-0096 — définition du pilote M1 : un rendu par statut Fighter réel (aucun XP, aucune donnée fictive). */
export type Orientation = 'face' | 'trois-quarts' | 'profil'
export type Expression = 'sourire' | 'determine' | 'serieux' | 'veteran'
export type Outfit = 'rashguard-noir' | 'kimono-blanc' | 'rashguard-vert-jaune' | 'kimono-marine' | 'kimono-noir-or' | 'kimono-noir-or-champion'

export interface M1Look { statusId: string; morphotype: 'M1'; orientation: Orientation; expression: Expression; outfit: Outfit; accent: string; ring: number; light: number }

export const M1_LOOKS: M1Look[] = [
  { statusId: 'contender', morphotype: 'M1', orientation: 'face', expression: 'sourire', outfit: 'rashguard-noir', accent: '#8C8579', ring: 1, light: 0 },
  { statusId: 'prospect', morphotype: 'M1', orientation: 'trois-quarts', expression: 'determine', outfit: 'kimono-blanc', accent: '#B07A45', ring: 2, light: 0.15 },
  { statusId: 'prelim', morphotype: 'M1', orientation: 'face', expression: 'determine', outfit: 'rashguard-vert-jaune', accent: '#D9531E', ring: 3, light: 0.3 },
  { statusId: 'maincard', morphotype: 'M1', orientation: 'trois-quarts', expression: 'serieux', outfit: 'kimono-marine', accent: '#B3261E', ring: 4, light: 0.45 },
  { statusId: 'topcontender', morphotype: 'M1', orientation: 'trois-quarts', expression: 'veteran', outfit: 'kimono-noir-or', accent: '#C9A15B', ring: 5, light: 0.6 },
  { statusId: 'champion', morphotype: 'M1', orientation: 'profil', expression: 'veteran', outfit: 'kimono-noir-or-champion', accent: '#E6C988', ring: 6, light: 0.85 },
]

