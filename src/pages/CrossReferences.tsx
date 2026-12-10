import { useState } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow } from '../lib/api'
import { suggestReferences } from '../lib/crossRefs'
import type { CrossRef, CrossRefRelation, ReferenceTechnique, Technique } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, Loading, PageHeader, Stat } from '../components/ui'

export default function CrossReferences() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques', 'name')
  const refs = useRows<ReferenceTechnique>('references', 'name')
  const cross = useRows<CrossRef>('crossRefs')
  const [error, setError] = useState<string | null>(null)
  const [manual, setManual] = useState<Record<string, string>>({})
  const [relation, setRelation] = useState<CrossRefRelation>('identique')
  if (!member) return null
  const mine = techniques.rows.filter((t) => t.owner_id === member.user_id)
  const myCross = cross.rows.filter((c) => c.owner_id === member.user_id)
  const covered = new Set(myCross.map((c) => c.technique_id))
  const pct = mine.length ? Math.round((covered.size / mine.length) * 100) : 0

  async function link(techId: string, refId: string) {
    try { setError(null); await insertRow('crossRefs', { technique_id: techId, reference_id: refId, relation }); await cross.reload() } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }

  return (
    <>
      <PageHeader title="Correspondances" subtitle="Relier chaque fiche personnelle au référentiel externe : même technique, variante ou technique liée." />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Fiches reliées" value={`${covered.size}/${mine.length}`} />
        <Stat label="Couverture" value={`${pct} %`} />
        <Stat label="Entrées référentiel" value={refs.rows.length} />
      </div>
      <div className="mb-4 flex items-center gap-2 text-sm">
        <span>Type de lien pour les nouveaux rattachements :</span>
        <select className="input w-auto" value={relation} onChange={(e) => setRelation(e.target.value as CrossRefRelation)} aria-label="Type de lien">
          <option value="identique">Identique</option><option value="variante">Variante</option><option value="liee">Liée</option>
        </select>
      </div>
      <ErrorText error={error} />
      {techniques.loading || refs.loading ? <Loading /> : !mine.length ? <Empty>Aucune fiche personnelle.</Empty> : !refs.rows.length ? <Empty>Le référentiel est vide : commence par l'alimenter.</Empty> : (
        <div className="space-y-3">
          {mine.map((t) => {
            const linked = myCross.filter((c) => c.technique_id === t.id)
            const sugg = suggestReferences(t, refs.rows, linked.map((l) => l.reference_id)).slice(0, 3)
            return (
              <Card key={t.id}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{t.name} {t.uncertain && <Badge tone="warn">À valider</Badge>}</p>
                    <div className="mt-1 flex flex-wrap gap-2 text-sm">
                      {linked.length ? linked.map((c) => (
                        <span key={c.id} className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 text-accent">
                          {refs.rows.find((r) => r.id === c.reference_id)?.name} · {c.relation}
                          <button aria-label="Retirer le lien" className="ml-1 text-stone-500 hover:text-red-700" onClick={() => void deleteRow('crossRefs', c.id).then(cross.reload)}>×</button>
                        </span>
                      )) : <span className="text-stone-400">Non reliée</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select className="input w-56" value={manual[t.id] ?? ''} onChange={(e) => setManual({ ...manual, [t.id]: e.target.value })} aria-label={`Référence pour ${t.name}`}>
                      <option value="">Choisir une référence…</option>
                      {refs.rows.filter((r) => r.kind !== 'principe').map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                    </select>
                    <button className="btn-secondary" disabled={!manual[t.id]} onClick={() => void link(t.id, manual[t.id])}>Lier</button>
                  </div>
                </div>
                {sugg.length > 0 && (
                  <div className="mt-3">
                    <CardTitle>Suggestions</CardTitle>
                    <div className="flex flex-wrap gap-2">
                      {sugg.map((s) => <button key={s.reference.id} className="rounded-full border border-dashed border-accent px-3 py-1 text-xs text-accent hover:bg-accent/5" onClick={() => void link(t.id, s.reference.id)}>+ {s.reference.name} <span className="text-stone-400">({s.matched})</span></button>)}
                    </div>
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
