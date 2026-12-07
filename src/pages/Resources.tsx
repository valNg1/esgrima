import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useRows } from '../hooks/useRows'
import { useSession } from '../lib/session'
import { deleteRow, removeFile, signedFileUrl } from '../lib/api'
import { resourceLabel } from '../lib/resourceLibrary'
import type { Resource, ResourceKind, ResourceLink, Technique } from '../types'
import { Empty, ErrorText, Loading, PageHeader } from '../components/ui'

const FILTERS: { label: string; kinds: ResourceKind[] | null }[] = [
  { label: 'Tout', kinds: null },
  { label: 'Vidéos', kinds: ['youtube'] },
  { label: 'Liens', kinds: ['link'] },
  { label: 'Photos & PDF', kinds: ['photo', 'pdf'] },
  { label: 'Notes', kinds: ['note'] },
]
const ICON: Record<ResourceKind, string> = { youtube: '▶', link: '🔗', photo: '🖼', pdf: '📄', note: '✎' }

export default function Resources() {
  const { member } = useSession()
  const resources = useRows<Resource>('resources', 'created_at', false)
  const links = useRows<ResourceLink>('resourceLinks')
  const techniques = useRows<Technique>('techniques')
  const [filter, setFilter] = useState(0)
  const [error, setError] = useState<string | null>(null)
  if (!member) return null
  const names = new Map(techniques.rows.map((t) => [t.id, t.name]))
  const kinds = FILTERS[filter].kinds
  const mine = resources.rows.filter((r) => r.owner_id === member.user_id && (!kinds || kinds.includes(r.kind)))

  async function open(r: Resource) {
    if (r.url) window.open(r.url, '_blank', 'noopener')
    else if (r.storage_path) window.open(await signedFileUrl(r.storage_path), '_blank', 'noopener')
  }
  async function remove(r: Resource) {
    if (!window.confirm(`Supprimer définitivement « ${resourceLabel(r)} » de toutes tes techniques ?`)) return
    try {
      setError(null)
      await deleteRow('resources', r.id)
      if (r.storage_path) await removeFile(r.storage_path).catch(() => {})
      await Promise.all([resources.reload(), links.reload()])
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
  }

  return (
    <>
      <PageHeader title="Mes ressources" subtitle="Vidéos, liens, photos, PDF et notes. Une même ressource peut nourrir plusieurs techniques." />
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f, i) => (
          <button key={f.label} type="button" onClick={() => setFilter(i)} aria-pressed={filter === i}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${filter === i ? 'border-brand-green bg-brand-green text-white' : 'border-stone-300 bg-white text-stone-600'}`}>{f.label}</button>
        ))}
      </div>
      <ErrorText error={error} />
      {resources.loading ? <Loading /> : mine.length ? (
        <ul className="space-y-2">
          {mine.map((r) => {
            const caps = links.rows.filter((l) => l.resource_id === r.id).map((l) => ({ id: l.technique_id, name: names.get(l.technique_id) ?? '—' }))
            const label = resourceLabel(r)
            return (
              <li key={r.id} className="flex items-start gap-3 rounded-2xl border border-stone-200 bg-white p-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sand text-lg" aria-hidden="true">{ICON[r.kind]}</span>
                <div className="min-w-0 flex-1">
                  {r.kind === 'note' ? <p className="text-sm font-medium">{label}</p> : <button type="button" className="text-left text-sm font-medium text-brand-blue underline" onClick={() => void open(r)}>{label}</button>}
                  <p className="mt-1 flex flex-wrap gap-1 text-xs">
                    {caps.length ? caps.map((c) => <Link key={c.id} to={`/capsule/${c.id}`} className="rounded-full bg-brand-green/10 px-2 py-0.5 text-brand-green">{c.name}</Link>) : <span className="text-stone-400">Aucune technique associée</span>}
                  </p>
                </div>
                <button type="button" className="text-xs text-stone-400 underline hover:text-red-700" onClick={() => void remove(r)} aria-label={`Supprimer : ${label}`}>Supprimer</button>
              </li>
            )
          })}
        </ul>
      ) : <Empty>Aucune ressource. Ajoute-en depuis l'onglet Ressources d'une technique.</Empty>}
    </>
  )
}
