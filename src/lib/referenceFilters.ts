/* ESG-0063 — Filtres et libellés du référentiel. Une classification absente est affichée « inconnue », jamais devinée. */
import type { ReferenceTechnique } from '../types'
import { normalizeText } from './text'

export const UNKNOWN = '__inconnu__'
export const BELTS = ['blanche', 'bleue', 'violette', 'marron', 'noire'] as const
export const BELT_LABELS: Record<string, string> = { blanche: 'Blanche', bleue: 'Bleue', violette: 'Violette', marron: 'Marron', noire: 'Noire' }
export const GI_LABELS: Record<string, string> = { gi: 'Gi uniquement', nogi: 'No-Gi uniquement', both: 'Gi et No-Gi' }

export type ReferenceFilters = { q: string; kind: string; family: string; belt: string; position: string; gi: string; fundamental: string }
export const EMPTY_FILTERS: ReferenceFilters = { q: '', kind: '', family: '', belt: '', position: '', gi: '', fundamental: '' }

const fundamentalKey = (v: boolean | null | undefined) => (v == null ? UNKNOWN : v ? 'fondamental' : 'complementaire')
const matches = (value: string | null | undefined, wanted: string) => !wanted || (wanted === UNKNOWN ? !value : value === wanted)

export function filterReferences(rows: ReferenceTechnique[], f: ReferenceFilters): ReferenceTechnique[] {
  const q = normalizeText(f.q)
  return rows.filter((r) =>
    (!q || normalizeText([r.name, ...r.aliases].join(' ')).includes(q))
    && (!f.kind || (r.kind ?? 'technique') === f.kind)
    && matches(r.family, f.family)
    && matches(r.belt_level, f.belt)
    && matches(r.position_start, f.position)
    && matches(r.gi, f.gi)
    && (!f.fundamental || fundamentalKey(r.fundamental) === f.fundamental))
}

export function filterOptions(rows: ReferenceTechnique[]) {
  const positions = [...new Set(rows.map((r) => r.position_start).filter((p): p is string => !!p))].sort((a, b) => a.localeCompare(b, 'fr'))
  return { positions }
}

export function describeRef(r: ReferenceTechnique) {
  const principle = r.kind === 'principe'
  const belt = r.belt_level ? BELT_LABELS[r.belt_level] ?? r.belt_level : null
  return {
    family: principle ? 'Principe pédagogique · non évaluable' : r.family ? `${r.family}${r.family_status === 'a_valider' ? ' (à valider)' : ''}` : 'Famille inconnue',
    grade: belt ? `${belt}${r.pedagogical_step ? ` · étape ${r.pedagogical_step}` : ''}` : 'Grade inconnu',
    positions: `${r.position_start ?? 'Départ inconnu'} → ${r.position_end ?? 'arrivée inconnue'}`,
    gi: r.gi ? GI_LABELS[r.gi] : 'Gi/No-Gi inconnu',
    fundamental: r.fundamental == null ? 'Fondamental ou complémentaire : inconnu' : r.fundamental ? 'Fondamental' : 'Complémentaire',
    origin: r.source_family ? `${r.source_label ?? 'Source'} · ${r.source_family}` : 'Fiche ESGRIMA',
  }
}
