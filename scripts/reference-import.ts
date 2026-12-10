/* ESG-0062 — Génère le payload d'import et le rapport à partir des fiches existantes (JSON exporté de esg_reference_techniques).
   Usage : npx tsx scripts/reference-import.ts existing.json > payload.json  (rapport sur stderr) */
import { readFileSync } from 'node:fs'
import { AMBIGUOUS_CANDIDATES, BASEJJB_CORPUS, HISTORICAL_LINKS } from '../src/data/basejjbCorpus'
import { buildImportPayload, corpusBreakdown, planReferenceImport, type ExistingReference } from '../src/lib/referenceImport'

const existing = JSON.parse(readFileSync(process.argv[2], 'utf8')) as ExistingReference[]
const plan = planReferenceImport(existing, BASEJJB_CORPUS, HISTORICAL_LINKS, AMBIGUOUS_CANDIDATES)
process.stderr.write(JSON.stringify({
  existing: existing.length, inserts: plan.inserts.length, links: plan.links.map((l) => [l.id, l.entry.canonicalKey]),
  known: plan.known.length, ambiguous: plan.ambiguous.map((a) => [a.entry.canonicalKey, a.ids]), duplicates: plan.duplicates,
  rejected: plan.rejected.map((r) => [r.entry.canonicalKey, r.reason]), breakdown: corpusBreakdown(BASEJJB_CORPUS),
}, null, 1) + '\n')
process.stdout.write(JSON.stringify(buildImportPayload(plan)))
