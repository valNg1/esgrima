// Emplacements des visuels (Sprint 1.3). Le DT dépose un fichier dans public/visuals/ puis renseigne son chemin ici.
// Tant qu'un emplacement vaut null, une composition graphique (carbone, motif, emblème) est affichée : aucune image inventée.
export const VISUAL_SLOTS = {
  'home-hero': null,
  'capsule-cover': null,
  'parcours-cover': null,
  'culture-cover': null,
  'presentes-cover': null,
  'login-hero': null,
  'inspiration-cover': null,
} as const satisfies Record<string, string | null>

export type VisualSlot = keyof typeof VISUAL_SLOTS

// Visuels par famille de techniques (ex. 'Soumissions': '/visuals/famille-soumissions.webp').
export const FAMILY_VISUALS: Record<string, string | null> = {}

export function visualUrl(slot: VisualSlot): string | null {
  return VISUAL_SLOTS[slot]
}

export function familyVisual(family: string | null | undefined): string | null {
  return family ? FAMILY_VISUALS[family] ?? null : null
}
