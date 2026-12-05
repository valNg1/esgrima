import { useEffect, useState, type FormEvent } from 'react'
import type { Resource } from '../types'
import { classifyFile, classifyUrl, resourceLabel } from '../lib/resourceLibrary'
import { youtubeEmbedUrl } from '../lib/resources'

export interface CapsuleResourcesProps {
  techniqueName: string
  searchUrl: string
  linked: Resource[]
  attachable: Resource[]
  onAddLink: (url: string) => Promise<void>
  onAddNote: (text: string) => Promise<void>
  onUploadFile: (file: File, kind: 'photo' | 'pdf' | 'note') => Promise<void>
  onAttach: (resourceId: string) => Promise<void>
  onUnlink: (resourceId: string) => Promise<void>
  onDelete: (r: Resource) => Promise<void>
  getFileUrl: (path: string) => Promise<string>
}

export default function CapsuleResources(p: CapsuleResourcesProps) {
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const [pick, setPick] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function run(fn: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try { await fn() } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }
  function addLink(e: FormEvent) {
    e.preventDefault()
    if (!classifyUrl(url)) { setError('Colle un lien http(s) valide : YouTube, article, Drive…'); return }
    void run(async () => { await p.onAddLink(url.trim()); setUrl('') })
  }
  function addNote(e: FormEvent) {
    e.preventDefault()
    if (!note.trim()) return
    void run(async () => { await p.onAddNote(note.trim()); setNote('') })
  }
  function upload(files: FileList | null) {
    const f = files?.[0]
    if (!f) return
    const c = classifyFile(f)
    if ('error' in c) { setError(c.error); return }
    void run(() => p.onUploadFile(f, c.kind))
  }

  return (
    <div className="space-y-6">
      {p.linked.length ? (
        <ul className="space-y-4">
          {p.linked.map((r) => <ResourceItem key={r.id} r={r} techniqueName={p.techniqueName} getFileUrl={p.getFileUrl}
            onUnlink={() => void run(() => p.onUnlink(r.id))}
            onDelete={() => { if (window.confirm(`Supprimer définitivement « ${resourceLabel(r)} » de toutes tes capsules ?`)) void run(() => p.onDelete(r)) }} />)}
        </ul>
      ) : (
        <p className="rounded-xl bg-sand p-4 text-sm text-stone-600">Pas encore de ressource. <a className="font-medium text-brand-blue underline" href={p.searchUrl} target="_blank" rel="noreferrer">Chercher sur YouTube ↗</a></p>
      )}

      <div className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4">
        <p className="text-sm font-semibold">Ajouter</p>
        <form onSubmit={addLink} className="flex gap-2">
          <input className="input text-base" inputMode="url" placeholder="https://youtu.be/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Lien vidéo ou web" />
          <button className="btn-primary shrink-0" disabled={busy} aria-label="Ajouter le lien">Lien</button>
        </form>
        <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-stone-300 px-3 text-sm text-stone-600 hover:border-brand-green">
          📎 Importer une photo, un PDF ou une note
          <input type="file" className="sr-only" accept="image/*,application/pdf,text/plain,.md,.txt" aria-label="Photo, PDF ou note" onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
        </label>
        <form onSubmit={addNote} className="space-y-2">
          <textarea className="input min-h-20 text-base" lang="fr" autoCapitalize="sentences" placeholder="Une astuce, un détail à retenir…" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note personnelle" />
          <button className="btn-secondary w-full" disabled={busy || !note.trim()} aria-label="Ajouter la note">Ajouter la note</button>
        </form>
        {p.attachable.length > 0 && (
          <div className="flex gap-2">
            <select className="input text-base" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Mes ressources">
              <option value="">Réutiliser une de mes ressources…</option>
              {p.attachable.map((r) => <option key={r.id} value={r.id}>{resourceLabel(r)}</option>)}
            </select>
            <button type="button" className="btn-secondary shrink-0" disabled={!pick || busy} onClick={() => void run(async () => { await p.onAttach(pick); setPick('') })}>Associer</button>
          </div>
        )}
        <p className="text-xs text-stone-400">Vidéos lourdes : colle un lien plutôt que d'importer le fichier. 10 Mo max par fichier.</p>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    </div>
  )
}

function ResourceItem({ r, techniqueName, getFileUrl, onUnlink, onDelete }: { r: Resource; techniqueName: string; getFileUrl: (p: string) => Promise<string>; onUnlink: () => void; onDelete: () => void }) {
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const embed = r.url ? youtubeEmbedUrl(r.url) : null
  useEffect(() => {
    let active = true
    if (r.storage_path) getFileUrl(r.storage_path).then((u) => { if (active) setFileUrl(u) }).catch(() => {})
    return () => { active = false }
  }, [r.storage_path, getFileUrl])
  const label = resourceLabel(r)
  return (
    <li className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
      {embed && (
        <div className="aspect-video bg-black">
          <iframe className="h-full w-full" src={embed} title={`Vidéo : ${label} — ${techniqueName}`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}
      {r.kind === 'photo' && fileUrl && <img src={fileUrl} alt={label} className="max-h-80 w-full bg-stone-100 object-contain" />}
      <div className="p-3">
        {r.kind === 'note' ? <p className="whitespace-pre-wrap text-sm">{r.note_text}</p>
          : r.kind === 'pdf' ? (fileUrl ? <a className="text-sm font-medium text-brand-blue underline" href={fileUrl} target="_blank" rel="noreferrer">📄 {label}</a> : <span className="text-sm">📄 {label}</span>)
          : r.kind === 'photo' ? <p className="text-sm text-stone-500">{label}</p>
          : <a className="text-sm font-medium text-brand-blue underline" href={r.url ?? '#'} target="_blank" rel="noreferrer">{embed ? '▶ ' : '🔗 '}{label} ↗</a>}
        <div className="mt-2 flex gap-4 text-xs text-stone-500">
          <button type="button" className="underline hover:text-ink" onClick={onUnlink} aria-label={`Retirer de cette capsule : ${label}`}>Retirer</button>
          <button type="button" className="underline hover:text-red-700" onClick={onDelete} aria-label={`Supprimer définitivement : ${label}`}>Supprimer</button>
        </div>
      </div>
    </li>
  )
}
