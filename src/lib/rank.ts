// Lot A — Revue PO du 07/12/2026, paliers et barème validés par l'arbitrage ARB-01 : le statut dépend UNIQUEMENT du capital de points.
// Six statuts, quatre barrettes par intervalle (cinq étapes égales), équivalences indicatives.
// Les statuts ESGRIMA ne sont pas des grades officiels de JJB ; les heures JJB sont des références de conception.

export interface Rank {
  id: string
  name: string
  minXp: number
  /** Points atteints avec les seules heures (10 points / heure). */
  hoursOnly: number
  /** Points atteints avec les seules techniques acquises (100 points / technique, ARB-01). */
  techniquesOnly: number
  /** Illustration d'un parcours mixte (non obligatoire). */
  mixed: string
  /** Équivalent JJB indicatif (non officiel). */
  belt: string
  /** Heures JJB de référence (conception ESGRIMA, pas une norme fédérale). */
  refHours: number
  tagline: string
}

export const POINTS_PER_HOUR = 10
export const POINTS_PER_ACQUIRED_TECHNIQUE = 100
/** Technique historique (déjà créditée de 20 points) qui devient acquise : +80. */
export const POINTS_PER_HISTORICAL_ACQUIRED = 80

export const RANKS: Rank[] = [
  { id: 'contender', name: 'Contender', minXp: 0, hoursOnly: 0, techniquesOnly: 0, mixed: 'Départ', belt: 'Blanche', refHours: 0, tagline: 'Bienvenue sur le tatami. Chaque entraînement compte.' },
  { id: 'prospect', name: 'Prospect', minXp: 2000, hoursOnly: 200, techniquesOnly: 20, mixed: '100 h + 10 techniques', belt: 'Blanche confirmée', refHours: 100, tagline: 'L’habitude est là. Tu fais partie du Fighting Club.' },
  { id: 'prelim', name: 'Prelim', minXp: 7500, hoursOnly: 750, techniquesOnly: 75, mixed: '450 h + 30 techniques', belt: 'Bleue', refHours: 450, tagline: 'Un jeu qui se construit, des rounds qui s’enchaînent.' },
  { id: 'maincard', name: 'Main Card', minXp: 16000, hoursOnly: 1600, techniquesOnly: 160, mixed: '1 000 h + 60 techniques', belt: 'Violette', refHours: 1000, tagline: 'Des années de tatami et un répertoire qui s’affirme.' },
  { id: 'topcontender', name: 'Top Contender', minXp: 27000, hoursOnly: 2700, techniquesOnly: 270, mixed: '1 700 h + 100 techniques', belt: 'Marron', refHours: 1700, tagline: 'Un pilier du club, au service du jeu de tous.' },
  { id: 'champion', name: 'Champion', minXp: 40000, hoursOnly: 4000, techniquesOnly: 400, mixed: '2 500 h + 150 techniques', belt: 'Noire', refHours: 2500, tagline: 'Une vie de tatami. Le jeu devient un art.' },
]

export const BARRETTE_LABELS = ['I', 'II', 'III', 'IV'] as const

function stepsOf(i: number): number[] {
  const from = RANKS[i].minXp
  const to = RANKS[i + 1]?.minXp
  if (to === undefined) return []
  return [1, 2, 3, 4].map((k) => from + ((to - from) * k) / 5)
}

export function barretteThresholds(): [string, number[]][] {
  return RANKS.slice(0, -1).map((r, i) => [r.name, stepsOf(i)])
}

export interface RankState {
  status: Rank
  index: number
  /** Barrettes acquises dans le statut courant (0..4). */
  barrettes: number
  /** « Prelim II », « Contender », « Champion »… */
  label: string
  /** Prochaine étape : barrette suivante, ou statut suivant après la barrette IV. null au statut Champion. */
  next: { label: string; at: number; isStatus: boolean } | null
  /** 0..1 vers la prochaine étape. */
  progress: number
  remaining: number
  /** Équivalents des points restants : heures seules OU techniques complètement acquises seules. */
  equivalent: { hours: number; techniques: number; historicalTechniques: number }
  /** Clé ordonnée (statut × 5 + barrettes) pour détecter un franchissement. */
  key: number
  xp: number
}

export function rankOf(points: number): RankState {
  const xp = Number.isFinite(points) ? Math.max(0, points) : 0
  let index = 0
  for (let k = 1; k < RANKS.length; k++) if (xp >= RANKS[k].minXp) index = k
  const status = RANKS[index]
  const steps = stepsOf(index)
  const barrettes = steps.filter((s) => xp >= s).length
  const label = barrettes ? `${status.name} ${BARRETTE_LABELS[barrettes - 1]}` : status.name
  const key = index * 5 + barrettes
  if (!steps.length) return { status, index, barrettes: 0, label, next: null, progress: 1, remaining: 0, equivalent: { hours: 0, techniques: 0, historicalTechniques: 0 }, key, xp }
  const next = barrettes < 4
    ? { label: `${status.name} ${BARRETTE_LABELS[barrettes]}`, at: steps[barrettes], isStatus: false }
    : { label: RANKS[index + 1].name, at: RANKS[index + 1].minXp, isStatus: true }
  const from = barrettes ? steps[barrettes - 1] : status.minXp
  const remaining = Math.max(0, Math.ceil(next.at - xp))
  return {
    status, index, barrettes, label, next, key, xp,
    progress: Math.min(1, Math.max(0, (xp - from) / (next.at - from))),
    remaining,
    equivalent: { hours: Math.ceil(remaining / POINTS_PER_HOUR), techniques: Math.ceil(remaining / POINTS_PER_ACQUIRED_TECHNIQUE), historicalTechniques: Math.ceil(remaining / POINTS_PER_HISTORICAL_ACQUIRED) },
  }
}

const nfr = (n: number) => n.toLocaleString('fr-FR')
const pl = (n: number, one: string, many: string) => `${nfr(n)} ${n > 1 ? many : one}`
/** Phrase d'équivalence des points restants ; l'option « techniques historiques » n'apparaît que si le pratiquant en a. */
export function equivalenceSentence(eq: RankState['equivalent'], historicalAvailable: number): string {
  const h = pl(eq.hours, 'heure', 'heures')
  const t = pl(eq.techniques, 'nouvelle technique acquise', 'nouvelles techniques acquises')
  if (historicalAvailable > 0) return `soit ${h}, ${t} ou ${nfr(eq.historicalTechniques)} de tes techniques historiques acquises, ou un mélange.`
  return `soit ${h} ou ${t}, ou un mélange.`
}
