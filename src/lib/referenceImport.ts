/* ESG-0062/0063 — Planificateur d'import du référentiel (repris de la branche feature/technical-progression-v2-s1).
   Pur : ne modifie jamais les fiches existantes. Les écritures sont faites par la fonction SQL esg_import_reference, idempotente. */
import type { Belt, CorpusEntry } from '../data/basejjbCorpus'

export type ExistingReference = { id: string; name: string; aliases: string[]; canonical_key: string | null; source_url: string | null }
export type Ambiguity = { entry: CorpusEntry; ids: string[]; reason: string }
type Candidates = Record<string, { ids: string[]; reason: string; proposal?: string | null; argument?: string }>
export type DuplicateReport = { reason: 'clé' | 'url' | 'nom'; first: string; second: string }
export type Rejection = { entry: CorpusEntry; reason: 'source invalide' | 'nom vide' }

export const canonicalName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function validSource(url: string) {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' && u.hostname === 'basejjb.fr'
  } catch {
    return false
  }
}

export function validateCorpus(corpus: CorpusEntry[]): { duplicates: DuplicateReport[]; rejected: Rejection[] } {
  const duplicates: DuplicateReport[] = []
  const rejected: Rejection[] = []
  const seen: CorpusEntry[] = []
  for (const entry of corpus) {
    if (!validSource(entry.sourceUrl)) { rejected.push({ entry, reason: 'source invalide' }); continue }
    if (!canonicalName(entry.name)) { rejected.push({ entry, reason: 'nom vide' }); continue }
    const byKey = seen.find((s) => s.canonicalKey === entry.canonicalKey)
    const byUrl = seen.find((s) => s.sourceUrl === entry.sourceUrl)
    const byName = seen.find((s) => s.kind === entry.kind && canonicalName(s.name) === canonicalName(entry.name))
    const hit = byKey ? ['clé', byKey] as const : byUrl ? ['url', byUrl] as const : byName ? ['nom', byName] as const : null
    if (hit) duplicates.push({ reason: hit[0], first: hit[1].canonicalKey, second: entry.canonicalKey })
    seen.push(entry)
  }
  return { duplicates, rejected }
}

export function planReferenceImport(
  existing: ExistingReference[], corpus: CorpusEntry[],
  links: Record<string, string>, candidates: Candidates,
) {
  const { duplicates, rejected } = validateCorpus(corpus)
  const excluded = new Set([...rejected.map((r) => r.entry), ...duplicates.map((d) => corpus.find((c) => c.canonicalKey === d.second))])
  const inserts: CorpusEntry[] = []
  const linked: { entry: CorpusEntry; id: string }[] = []
  const known: { entry: CorpusEntry; id: string }[] = []
  const ambiguous: Ambiguity[] = []
  const claimed = new Set<string>()
  const free = (r: ExistingReference) => !r.canonical_key && !claimed.has(r.id)

  for (const entry of corpus) {
    if (excluded.has(entry)) continue
    const already = existing.find((r) => r.canonical_key === entry.canonicalKey) ?? existing.find((r) => r.source_url === entry.sourceUrl)
    if (already) { known.push({ entry, id: already.id }); continue }
    const target = links[entry.canonicalKey] ? existing.find((r) => r.id === links[entry.canonicalKey] && free(r)) : undefined
    if (target) { linked.push({ entry, id: target.id }); claimed.add(target.id); continue }
    const explicit = candidates[entry.canonicalKey]
    if (explicit) {
      const ids = explicit.ids.filter((id) => existing.some((r) => r.id === id))
      if (ids.length) ambiguous.push({ entry, ids, reason: explicit.reason })
    } else {
      const names = new Set([entry.name, ...entry.aliases].map(canonicalName))
      const ids = existing.filter((r) => free(r) && [r.name, ...r.aliases].some((n) => names.has(canonicalName(n)))).map((r) => r.id)
      if (ids.length) ambiguous.push({ entry, ids, reason: 'Nom ou alias identique à une fiche existante : même technique ou homonyme ?' })
    }
    inserts.push(entry)
  }
  const touched = new Set([...linked, ...known].map((l) => l.id))
  return { candidates, inserts, links: linked, known, ambiguous, duplicates, rejected, preserved: existing.filter((r) => !r.canonical_key || touched.has(r.id)) }
}

export type ImportPlan = ReturnType<typeof planReferenceImport>
export interface ImportPayloadRow {
  canonical_key: string; kind: string; name: string; aliases: string[]; source_url: string; source_label: string; source_family: string
  family: string | null; family_status: string | null; family_argument: string | null; belt_level: Belt | null; pedagogical_step: number | null
  position_start: string | null; position_end: string | null; gi: string; fundamental: boolean; description: string; field_sources: Record<string, string>
  link_reference_id: string | null; candidate_ids: string[] | null; review_reason: string | null; proposed_status: string | null; proposal: string | null
}

export function buildImportPayload(plan: ImportPlan): ImportPayloadRow[] {
  const { candidates } = plan
  const rows = [...plan.known.map((k) => k.entry), ...plan.links.map((l) => l.entry), ...plan.inserts]
  return rows.map((e) => {
    const link = plan.links.find((l) => l.entry === e)
    const amb = plan.ambiguous.find((a) => a.entry === e)
    return {
      canonical_key: e.canonicalKey, kind: e.kind, name: e.name, aliases: e.aliases, source_url: e.sourceUrl, source_label: 'Base JJB',
      source_family: e.sourceFamily, family: e.family, family_status: e.familyStatus, family_argument: e.familyArgument, belt_level: e.belt, pedagogical_step: e.step,
      position_start: e.positionStart, position_end: e.positionEnd, gi: e.gi, fundamental: e.fundamental, description: e.description, field_sources: e.fieldSources,
      link_reference_id: link?.id ?? null, candidate_ids: amb?.ids ?? null, review_reason: amb?.reason ?? null,
      proposed_status: amb ? candidates[e.canonicalKey]?.proposal ?? null : null, proposal: amb ? candidates[e.canonicalKey]?.argument ?? null : null,
    }
  })
}

export function corpusBreakdown(corpus: CorpusEntry[]) {
  const techniques = corpus.filter((e) => e.kind === 'technique')
  const count = (key: (e: CorpusEntry) => string) => techniques.reduce<Record<string, number>>((acc, e) => ({ ...acc, [key(e)]: (acc[key(e)] ?? 0) + 1 }), {})
  return {
    techniques: techniques.length, principles: corpus.length - techniques.length,
    byFamily: count((e) => e.family ?? 'Inconnue'), byBelt: count((e) => e.belt ?? 'inconnue'),
    matrix: count((e) => `${e.family ?? 'Inconnue'}|${e.belt ?? 'inconnue'}`),
  }
}
