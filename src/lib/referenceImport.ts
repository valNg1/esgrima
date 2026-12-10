// ESG-0062/0063: pure import planner; never mutates existing records.
export type CorpusEntry = { name: string; aliases: string[]; source_url: string; kind: 'technique' | 'principle'; family: string | null; position_start: string | null; position_end: string | null; belt_level: string | null; gi: 'gi' | 'nogi' | 'both' | null; fundamental: boolean | null; description: string }
export type ExistingReference = { id: string; name: string; aliases: string[]; source_url?: string | null }
export const canonicalName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
export function planReferenceImport(existing: ExistingReference[], corpus: CorpusEntry[]) {
  const index = [...existing]
  const inserts: CorpusEntry[] = []
  const matches: { entry: CorpusEntry; ids: string[] }[] = []
  const ambiguous: { entry: CorpusEntry; ids: string[] }[] = []
  const principles: CorpusEntry[] = []
  const rejected: CorpusEntry[] = []
  for (const entry of corpus) {
    if (entry.kind === 'principle') { principles.push(entry); continue }
    let valid = false
    try { const url = new URL(entry.source_url); valid = url.protocol === 'https:' && url.hostname === 'basejjb.fr' } catch { /* invalid source */ }
    if (!valid || !canonicalName(entry.name) || !entry.description.trim()) { rejected.push(entry); continue }
    const names = new Set([entry.name, ...entry.aliases].map(canonicalName).filter(Boolean))
    const ids = index.filter(r => r.source_url === entry.source_url || [r.name, ...r.aliases].some(n => names.has(canonicalName(n)))).map(r => r.id)
    if (ids.length > 1) { ambiguous.push({ entry, ids }); continue }
    if (ids.length === 1) { matches.push({ entry, ids }); continue }
    inserts.push(entry)
    index.push({ id: 'pending:' + entry.source_url, name: entry.name, aliases: entry.aliases, source_url: entry.source_url })
  }
  return { inserts, matches, ambiguous, principles, rejected }
}
