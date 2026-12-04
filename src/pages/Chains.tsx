import { useState, type FormEvent } from 'react'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, insertRow } from '../lib/api'
import { buildChainGraph, chainPaths } from '../lib/chains'
import type { ChainKind, ChainLink, Technique } from '../types'
import { Badge, Card, CardTitle, Empty, ErrorText, Field, Loading, PageHeader } from '../components/ui'

const KINDS: Record<ChainKind, string> = { enchainement: 'Enchaînement', reaction: 'Si réaction', contre: 'Contre', sortie: 'Sortie' }

export default function Chains() {
  const { member } = useSession()
  const techniques = useRows<Technique>('techniques', 'name')
  const links = useRows<ChainLink>('chains')
  const [start, setStart] = useState('')
  const [form, setForm] = useState({ from: '', to: '', kind: 'enchainement' as ChainKind, trigger: '' })
  const [error, setError] = useState<string | null>(null)
  if (!member) return null
  const mine = techniques.rows.filter((t) => t.owner_id === member.user_id)
  const myLinks = links.rows.filter((l) => l.owner_id === member.user_id)
  const g = buildChainGraph(mine, myLinks)
  const name = (id: string) => g.byId.get(id)?.name ?? '—'
  const paths = start ? chainPaths(g, start, 6) : []

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!form.from || !form.to || form.from === form.to) { setError('Choisir deux techniques différentes.'); return }
    try {
      setError(null)
      await insertRow('chains', { from_technique_id: form.from, to_technique_id: form.to, kind: form.kind, trigger_text: form.trigger || null })
      setForm({ ...form, to: '', trigger: '' })
      await links.reload()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
  }

  const select = (value: string, onChange: (v: string) => void, label: string) => (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      <option value="">Choisir…</option>
      {mine.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  )

  return (
    <>
      <PageHeader title="Cartographie des enchaînements" subtitle="Ce qui mène à quoi : si je fais A et qu'il réagit ainsi, j'enchaîne sur B." />
      <ErrorText error={error} />
      {techniques.loading || links.loading ? <Loading /> : mine.length < 2 ? <Empty>Il faut au moins deux techniques dans la bibliothèque.</Empty> : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card>
            <CardTitle>Nouveau lien</CardTitle>
            <form onSubmit={add} className="space-y-3">
              <Field label="Depuis">{select(form.from, (v) => setForm({ ...form, from: v }), 'Depuis')}</Field>
              <Field label="Type"><select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as ChainKind })}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
              <Field label="Vers">{select(form.to, (v) => setForm({ ...form, to: v }), 'Vers')}</Field>
              <Field label="Déclencheur (réaction du partenaire)"><input className="input" value={form.trigger} onChange={(e) => setForm({ ...form, trigger: e.target.value })} placeholder="ex. il retire le bras" /></Field>
              <button className="btn-primary w-full">Relier</button>
            </form>
          </Card>
          <Card className="lg:col-span-2">
            <CardTitle>Explorer depuis une technique</CardTitle>
            {select(start, setStart, 'Technique de départ')}
            {start && (
              <ul className="mt-4 space-y-2">
                {paths.map((p, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-1 text-sm">
                    {p.map((id, j) => (
                      <span key={id} className="flex items-center gap-1">
                        {j > 0 && <span className="text-stone-400">→</span>}
                        <span className={`rounded-md px-2 py-1 ${j === 0 ? 'bg-ink text-white' : 'bg-stone-100'}`}>{name(id)}</span>
                      </span>
                    ))}
                    {p.length === 1 && <span className="text-stone-400">aucune suite cartographiée</span>}
                  </li>
                ))}
              </ul>
            )}
            {g.roots.length > 0 && <p className="mt-4 text-xs text-stone-500">Points d'entrée : {g.roots.map((t) => t.name).join(', ')}</p>}
          </Card>
          <Card className="lg:col-span-3">
            <CardTitle>Liens ({myLinks.length})</CardTitle>
            {myLinks.length ? (
              <ul className="divide-y divide-stone-100 text-sm">
                {myLinks.map((l) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="font-medium">{name(l.from_technique_id)}</span>
                    <Badge tone="accent">{KINDS[l.kind]}</Badge>
                    <span className="font-medium">{name(l.to_technique_id)}</span>
                    {l.trigger_text && <span className="text-stone-500">— si {l.trigger_text}</span>}
                    {l.note && <span className="text-stone-400">({l.note})</span>}
                    <button className="ml-auto text-xs text-stone-400 hover:text-red-700" onClick={() => void deleteRow('chains', l.id).then(links.reload)}>Supprimer</button>
                  </li>
                ))}
              </ul>
            ) : <Empty>Aucun enchaînement cartographié.</Empty>}
            {g.orphans.length > 0 && <p className="mt-3 text-xs text-stone-500">Techniques non reliées : {g.orphans.length}</p>}
          </Card>
        </div>
      )}
    </>
  )
}
