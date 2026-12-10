/* ESG-0061 — Les huit grandes familles du JJB, axes du profil de combattant (spider chart).
   « Transitions » et « Drills » ne sont pas des familles : ces techniques sont à classer par le combattant. */
export const MAIN_FAMILIES = ['Combat debout', 'Gardes', 'Passages de garde', 'Renversements', 'Contrôles et immobilisations',
  'Prises du dos', 'Évasions et défenses', 'Soumissions'] as const
export type MainFamily = (typeof MAIN_FAMILIES)[number]
export const SHORT_LABELS: Record<MainFamily, string> = {
  'Combat debout': 'Debout', Gardes: 'Gardes', 'Passages de garde': 'Passages', Renversements: 'Renversements',
  'Contrôles et immobilisations': 'Contrôles', 'Prises du dos': 'Dos', 'Évasions et défenses': 'Défenses', Soumissions: 'Soumissions',
}
export const isMainFamily = (value: string | null | undefined): value is MainFamily => !!value && (MAIN_FAMILIES as readonly string[]).includes(value)

type Scored = { ease: number | null; efficacy: number | null; experience: number | null }
type Row = Scored & { id: string; name: string; category?: string | null }

/** Moyenne des axes notés d'une technique (facilité, efficacité, expérience), ou null sans note. */
export function techniqueScore(r: Scored): number | null {
  const scores = [r.ease, r.efficacy, r.experience].filter((n): n is number => n != null)
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null
}

const round1 = (n: number) => Math.round(n * 10) / 10

/** Un axe par famille : moyenne (1 à 5) des techniques évaluées ; famille sans évaluation = null. */
export function familyProfile<T extends Row>(rows: T[]) {
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, 'fr')
  const axes = MAIN_FAMILIES.map((family) => {
    const techniques = rows.filter((r) => r.category === family).map((r) => ({ ...r, score: techniqueScore(r) }))
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || byName(a, b))
    const scores = techniques.map((t) => t.score).filter((n): n is number => n != null)
    return { family, value: scores.length ? round1(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      evaluated: scores.length, total: techniques.length, techniques }
  })
  return { axes, toClassify: rows.filter((r) => !isMainFamily(r.category)).sort(byName) }
}
