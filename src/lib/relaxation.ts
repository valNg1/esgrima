/* Retour PO du 22/12/2026 — 9e axe du radar : Relâchement, auto-évalué par séance (1 à 5, facultatif), jamais attribué
   automatiquement. Axe = moyenne des 5 dernières séances notées ; sans note = null (« non évaluée »), jamais zéro.
   La cible pédagogique est proposée par défaut : À valider par le DT. */
export const RELAXATION_WINDOW = 5
export const RELAXATION_TARGET = 4

export const isRelaxationScore = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 5

type Row = { owner_id: string; session_date: string; created_at: string; relaxation?: number | null }

export function relaxationAxis(sessions: Row[], me: string): { value: number | null; evaluated: number; total: number } {
  const rated = sessions.filter((s) => s.owner_id === me && isRelaxationScore(s.relaxation))
    .sort((a, b) => b.session_date.localeCompare(a.session_date) || b.created_at.localeCompare(a.created_at))
  const recent = rated.slice(0, RELAXATION_WINDOW)
  const value = recent.length ? recent.reduce((sum, s) => sum + (s.relaxation as number), 0) / recent.length : null
  return { value, evaluated: recent.length, total: rated.length }
}

export const RELAXATION_OPTION_LABELS: Record<number, string> = {
  1: '1 · crispé en continu',
  2: '2',
  3: '3 · relâché par moments',
  4: '4',
  5: '5 · relâché, tension ciblée',
}

export const RELAXATION_QUESTIONS = [
  'Ai-je forcé pour compenser la technique ?',
  'Ma respiration est-elle restée régulière ?',
  'Ai-je tendu seulement pour projeter ou finir ?',
] as const
