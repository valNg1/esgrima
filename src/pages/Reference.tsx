import { referenceCoverage } from '../lib/referenceCoverage'
import { useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { canManage } from '../lib/roles'
import { deleteRow, insertRow, updateRow } from '../lib/api'
import { normalizeText } from '../lib/text'
import type { CrossRef, ReferenceTechnique } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

type Draft = { name: string; aliases: string; category: string; position_start: string; description: string; source_label: string; source_url: string; belt_level: string }
const EMPTY: Draft = { name: '', aliases: '', category: '', position_start: '', description: '', source_label: '', source_url: '', belt_level: '' }

export default function Reference() {
  const { member } = useSession()
  const staff = canManage(member?.role)
  const refs = useRows<ReferenceTechnique>('references', 'name')
  const cross = useRows<CrossRef>('crossRefs')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<ReferenceTechnique | 'new' | null>(null)
  const [d, setD] = useState<Draft>(EMPTY)
  const [error, setError] = useState<string | null>(null)

  const coverage = referenceCoverage(refs.rows, cross.rows.filter((link) => link.owner_id === member?.user_id))
  const nq = normalizeText(q)
  const list = refs.rows.filter((r) => !nq || normalizeText([r.name, ...r.aliases, r.category ?? ''].join(' ')).includes(nq))

  function open(r: ReferenceTechnique | 'new') {
    setEditing(r)
    setD(r === 'new' ? EMPTY : { name: r.name, aliases: r.aliases.join(', '), category: r.category ?? '', position_start: r.position_start ?? '', description: r.description ?? '', source_label: r.source_label ?? '', source_url: r.source_url ?? '', belt_level: r.belt_level ?? '' })
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    const row = {
      name: d.name.trim(), aliases: d.aliases.split(',').map((s) => s.trim()).filter(Boolean),
      category: d.category || null, position_start: d.position_start || null, description: d.description || null,
      source_label: d.source_label || null, source_url: d.source_url || null, belt_level: d.belt_level || null,
    }
    try {
      setError(null)
      if (editing === 'new') await insertRow('references', row)
      else if (editing) await updateRow('references', editing.id, row)
      setEditing(null)
      await refs.reload()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }
  const f = (k: keyof Draft) => (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value })

  return (
    <>
      <PageHeader title="Référentiel technique" subtitle="Nomenclature externe partagée : noms, alias, sources. Sert de point d'ancrage aux correspondances." action={staff ? <button className="btn-primary" onClick={() => open('new')}>Ajouter une entrée</button> : undefined} />
      <ErrorText error={error} />
      {refs.rows.length > 0 && !cross.loading && !cross.error && (
        <Card className="mb-6">
          <CardTitle>Couverture de mon arsenal</CardTitle>
          <p className="mb-3 text-sm">Entrées reliées à une technique de ton arsenal par une correspondance enregistrée.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {([['Par famille', coverage.families], ['Par position', coverage.positions]] as const).map(([label, groups]) => (
              <section key={label}>
                <h3 className="font-semibold">{label}</h3>
                <dl className="mt-2 space-y-1">
                  {groups.map((group) => <div key={group.name} className="flex items-center justify-between gap-2 text-sm">
                    <dt>{group.name}</dt><dd className="tabular-nums">{group.matched} / {group.total}</dd>
                  </div>)}
                </dl>
              </section>
            ))}
          </div>
        </Card>
      )}
      {editing && staff && (
        <Card className="mb-6">
          <CardTitle>{editing === 'new' ? 'Nouvelle entrée' : `Modifier · ${editing.name}`}</CardTitle>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <Field label="Nom *"><input className="input" required value={d.name} onChange={f('name')} /></Field>
            <Field label="Alias (virgules)"><input className="input" value={d.aliases} onChange={f('aliases')} /></Field>
            <Field label="Catégorie"><input className="input" value={d.category} onChange={f('category')} /></Field>
            <Field label="Position"><input className="input" value={d.position_start} onChange={f('position_start')} /></Field>
            <Field label="Niveau de ceinture"><input className="input" value={d.belt_level} onChange={f('belt_level')} /></Field>
            <Field label="Source (libellé)"><input className="input" value={d.source_label} onChange={f('source_label')} /></Field>
            <div className="sm:col-span-2"><Field label="Source (URL)"><input className="input" type="url" value={d.source_url} onChange={f('source_url')} /></Field></div>
            <div className="sm:col-span-2"><Field label="Description (reformulée, jamais copiée)"><textarea className="input h-24" value={d.description} onChange={f('description')} /></Field></div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="btn-secondary" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn-primary">Enregistrer</button>
            </div>
          </form>
        </Card>
      )}
      <input className="input mb-4 max-w-sm" placeholder="Rechercher un nom ou un alias…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Rechercher" />
      {refs.loading ? <Loading /> : list.length ? (
        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-stone-50 text-xs uppercase tracking-wider text-stone-500">
              <tr><th className="p-3">Nom</th><th className="p-3">Alias</th><th className="p-3">Catégorie</th><th className="p-3">Source</th><th className="p-3">Liens</th>{staff && <th className="p-3" />}</tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {list.map((r) => (
                <tr key={r.id}>
                  <td className="p-3 font-medium">{r.name}{r.belt_level && <span className="ml-2"><Badge>{r.belt_level}</Badge></span>}</td>
                  <td className="p-3 text-stone-600">{r.aliases.join(', ')}</td>
                  <td className="p-3">{r.category}</td>
                  <td className="p-3">{r.source_url ? <a className="text-accent underline" href={r.source_url} target="_blank" rel="noreferrer">{r.source_label ?? 'lien'}</a> : r.source_label}</td>
                  <td className="p-3">{cross.rows.filter((c) => c.reference_id === r.id).length}</td>
                  {staff && (
                    <td className="whitespace-nowrap p-3 text-right">
                      <button className="text-xs underline" onClick={() => open(r)}>Modifier</button>
                      <button className="ml-3 text-xs text-red-700 underline" onClick={() => { if (window.confirm(`Supprimer « ${r.name} » du référentiel ?`)) void deleteRow('references', r.id).then(refs.reload).catch((e: Error) => setError(e.message)) }}>Supprimer</button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <Empty>{refs.rows.length ? 'Aucun résultat.' : staff ? 'Référentiel vide. Ajoute les premières entrées.' : 'Référentiel en cours de constitution.'}</Empty>}
    </>
  )
}
