import { useEffect, useRef, useState } from 'react'
import type { Resource } from '../types'
import { classifyFile, extractUrl, resourceLabel } from '../lib/resourceLibrary'
import { youtubeEmbedUrl } from '../lib/resources'
import StarRating from './StarRating'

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
  onRate: (resourceId: string, rating: number, comment: string | null) => Promise<void>
  getFileUrl: (path: string) => Promise<string>
}

type Mode = null | 'menu' | 'link' | 'file' | 'note' | 'mine'

export default function CapsuleResources(p: CapsuleResourcesProps) {
  const [mode, setMode] = useState<Mode>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cardError, setCardError] = useState<string | null>(null)

  async function cardAction(fn: () => Promise<void>) {
    setCardError(null)
    try { await fn() } catch (e) { setCardError(e instanceof Error ? e.message : String(e)) }
  }
  function close(message?: string) {
    setMode(null)
    setError(null)
    if (message) setToast(message)
  }

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => { setToast(null); setMode('menu') }}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-green/40 bg-white text-base font-semibold text-brand-green transition active:scale-[0.99]">+ Ajouter</button>
      {toast && <p role="status" className="rounded-xl bg-brand-green/10 px-3 py-2 text-sm font-medium text-brand-green">✓ {toast}</p>}
      {cardError && <p role="alert" className="text-sm text-red-700">{cardError}</p>}

      {p.linked.length ? (
        <ul className="space-y-4">
          {p.linked.map((r) => (
            <ResourceCard key={r.id} r={r} techniqueName={p.techniqueName} getFileUrl={p.getFileUrl}
              onRate={(n, c) => cardAction(() => p.onRate(r.id, n, c))}
              onUnlink={() => void cardAction(() => p.onUnlink(r.id))}
              onDelete={() => { if (window.confirm(`Supprimer définitivement « ${resourceLabel(r)} » de toutes tes techniques ?`)) void cardAction(() => p.onDelete(r)) }} />
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl bg-white p-5 text-center ring-1 ring-sand-dark">
          <p className="text-3xl" aria-hidden="true">🎬</p>
          <p className="mt-1 text-sm text-stone-600">Garde ici les vidéos, photos et astuces qui t'aident sur {p.techniqueName}.</p>
          <a className="mt-3 inline-block rounded-full bg-sand px-4 py-2 text-sm font-medium text-brand-blue" href={p.searchUrl} target="_blank" rel="noreferrer">Chercher sur YouTube ↗</a>
        </div>
      )}

      {mode && (
        <AddSheet mode={mode} setMode={setMode} p={p} error={error} setError={setError} onDone={close} />
      )}
    </div>
  )
}

function AddSheet({ mode, setMode, p, error, setError, onDone }: { mode: Exclude<Mode, null>; setMode: (m: Mode) => void; p: CapsuleResourcesProps; error: string | null; setError: (e: string | null) => void; onDone: (msg?: string) => void }) {
  const [url, setUrl] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const firstField = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  useEffect(() => { firstField.current?.focus() }, [mode])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onDone() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onDone])

  async function run(fn: () => Promise<void>, msg: string) {
    setBusy(true)
    setError(null)
    try { await fn(); onDone(msg) } catch (e) { setError(e instanceof Error ? e.message : String(e)) } finally { setBusy(false) }
  }
  function saveLink() {
    const clean = extractUrl(url)
    if (!clean) { setError('Aucun lien trouvé. Colle l’adresse de la vidéo (YouTube, Instagram, Drive…).'); return }
    void run(() => p.onAddLink(clean), youtubeEmbedUrl(clean) ? 'Vidéo ajoutée à la technique.' : 'Lien ajouté à la technique.')
  }
  function upload(files: FileList | null) {
    const f = files?.[0]
    if (!f) return
    const c = classifyFile(f)
    if ('error' in c) { setError(c.error); return }
    void run(() => p.onUploadFile(f, c.kind), `${c.kind === 'photo' ? 'Photo' : c.kind === 'pdf' ? 'PDF' : 'Note'} ajouté${c.kind === 'photo' || c.kind === 'note' ? 'e' : ''}.`)
  }

  const tiles: { m: Mode; icon: string; label: string; hint: string }[] = [
    { m: 'link', icon: '▶', label: 'Vidéo ou lien', hint: 'YouTube, Instagram, site…' },
    { m: 'file', icon: '📷', label: 'Photo, PDF', hint: 'depuis le téléphone' },
    { m: 'note', icon: '✎', label: 'Note', hint: 'une astuce à retenir' },
    ...(p.attachable.length ? [{ m: 'mine' as Mode, icon: '↺', label: 'Mes ressources', hint: 'réutiliser sans copier' }] : []),
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center" onClick={() => onDone()}>
      <div role="dialog" aria-modal="true" aria-label="Ajouter une ressource" onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl bg-sand p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          {mode !== 'menu' ? <button type="button" className="text-sm text-stone-500" onClick={() => { setError(null); setMode('menu') }}>← Retour</button> : <span className="font-display text-lg">Ajouter</span>}
          <button type="button" aria-label="Fermer" className="rounded-full px-2 text-2xl leading-none text-stone-400" onClick={() => onDone()}>×</button>
        </div>
        {mode === 'menu' && (
          <div className="grid grid-cols-2 gap-3">
            {tiles.map((t) => (
              <button key={t.label} type="button" onClick={() => setMode(t.m)} aria-label={t.label}
                className="flex min-h-28 flex-col items-start justify-between rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-sand-dark transition active:scale-[0.98]">
                <span className="text-2xl" aria-hidden="true">{t.icon}</span>
                <span><span className="block font-semibold">{t.label}</span><span className="text-xs text-stone-500">{t.hint}</span></span>
              </button>
            ))}
          </div>
        )}
        {mode === 'link' && (
          <div className="space-y-3">
            <input ref={firstField} className="input min-h-12 text-base" inputMode="url" autoComplete="off" placeholder="Colle le lien ici" value={url}
              onChange={(e) => { setUrl(e.target.value); setError(null) }} onKeyDown={(e) => { if (e.key === 'Enter') saveLink() }} aria-label="Lien vidéo ou web" />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="button" className="btn-primary min-h-12 w-full" disabled={busy || !url.trim()} onClick={saveLink} aria-label="Enregistrer le lien">{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
            <p className="text-xs text-stone-500">Astuce : dans YouTube, « Partager » → « Copier le lien », puis colle-le ici. Le texte autour du lien est ignoré.</p>
          </div>
        )}
        {mode === 'file' && (
          <div className="space-y-3">
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-green/40 bg-white text-sm text-stone-600">
              <span className="text-3xl" aria-hidden="true">📷</span>Choisir une photo, un PDF ou une note
              <input type="file" className="sr-only" accept="image/*,application/pdf,text/plain,.md,.txt" aria-label="Photo, PDF ou note" onChange={(e) => { upload(e.target.files); e.target.value = '' }} />
            </label>
            {busy && <p className="text-sm text-stone-500">Import en cours…</p>}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <p className="text-xs text-stone-500">10 Mo max. Pour une vidéo, colle plutôt un lien.</p>
          </div>
        )}
        {mode === 'note' && (
          <div className="space-y-3">
            <textarea ref={firstField} className="input min-h-28 text-base" lang="fr" autoCapitalize="sentences" placeholder="Une astuce, un détail à retenir… (🎙 dictée possible)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note personnelle" />
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <button type="button" className="btn-primary min-h-12 w-full" disabled={busy || !note.trim()} onClick={() => void run(() => p.onAddNote(note.trim()), 'Note ajoutée.')} aria-label="Enregistrer la note">Enregistrer</button>
          </div>
        )}
        {mode === 'mine' && (
          <ul className="max-h-72 space-y-2 overflow-auto">
            {p.attachable.map((r) => (
              <li key={r.id}>
                <button type="button" className="w-full rounded-xl bg-white px-4 py-3 text-left text-sm ring-1 ring-sand-dark" disabled={busy}
                  onClick={() => void run(() => p.onAttach(r.id), 'Ressource associée à la technique.')}>{resourceLabel(r)}</button>
              </li>
            ))}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          </ul>
        )}
      </div>
    </div>
  )
}

function ResourceCard({ r, techniqueName, getFileUrl, onRate, onUnlink, onDelete }: {
  r: Resource; techniqueName: string; getFileUrl: (p: string) => Promise<string>
  onRate: (n: number, c: string | null) => Promise<void>; onUnlink: () => void; onDelete: () => void
}) {
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [review, setReview] = useState(false)
  const [text, setText] = useState(r.rating_comment ?? '')
  const [localRating, setLocalRating] = useState<number | null>(null)
  const rating = localRating ?? r.rating
  function rate(n: number, c: string | null) {
    setLocalRating(n)
    return onRate(n, c)
  }
  const embed = r.url ? youtubeEmbedUrl(r.url) : null
  const label = resourceLabel(r)
  const isVideo = !!embed
  useEffect(() => {
    let active = true
    if (r.storage_path) getFileUrl(r.storage_path).then((u) => { if (active) setFileUrl(u) }).catch(() => {})
    return () => { active = false }
  }, [r.storage_path, getFileUrl])

  return (
    <li className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-sand-dark">
      {embed && (
        <div className="aspect-video bg-black">
          <iframe className="h-full w-full" src={embed} title={`Vidéo : ${label} — ${techniqueName}`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" />
        </div>
      )}
      {r.kind === 'photo' && fileUrl && <img src={fileUrl} alt={label} className="max-h-80 w-full bg-stone-100 object-contain" />}
      <div className="p-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            {r.kind === 'note' ? <p className="whitespace-pre-wrap text-[15px]">{r.note_text}</p>
              : r.kind === 'pdf' ? (fileUrl ? <a className="text-sm font-medium text-brand-blue underline" href={fileUrl} target="_blank" rel="noreferrer">📄 {label}</a> : <span className="text-sm">📄 {label}</span>)
              : r.kind === 'photo' ? <p className="text-sm text-stone-500">{label}</p>
              : <a className="text-sm font-medium text-brand-blue underline" href={r.url ?? '#'} target="_blank" rel="noreferrer">{isVideo ? '▶ ' : '🔗 '}{label} ↗</a>}
          </div>
          <div className="relative">
            <button type="button" aria-label={`Options : ${label}`} aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="rounded-full px-2 text-xl leading-none text-stone-400">⋯</button>
            {menu && (
              <div className="absolute right-0 z-10 mt-1 w-56 rounded-xl bg-white p-1 text-sm shadow-lg ring-1 ring-sand-dark">
                <button type="button" className="block w-full rounded-lg px-3 py-2 text-left hover:bg-sand" onClick={() => { setMenu(false); onUnlink() }}>Retirer de cette technique</button>
                <button type="button" className="block w-full rounded-lg px-3 py-2 text-left text-red-700 hover:bg-sand" onClick={() => { setMenu(false); onDelete() }}>Supprimer définitivement</button>
              </div>
            )}
          </div>
        </div>
        {isVideo && (
          <div className="mt-2 border-t border-sand pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-stone-500">{rating ? 'Ton avis' : 'Cette vidéo t’a aidé ?'}</span>
              <StarRating value={rating} onChange={(n) => void rate(n, r.rating_comment)} label={`Avis sur la vidéo ${label}`} />
            </div>
            {r.rating_comment && !review && <p className="mt-1 text-sm italic text-stone-600">« {r.rating_comment} »</p>}
            {rating && !review && <button type="button" className="mt-1 text-xs text-brand-green underline" onClick={() => setReview(true)}>{r.rating_comment ? 'Modifier l’avis' : 'Ajouter un avis'}</button>}
            {review && (
              <div className="mt-2 space-y-2">
                <textarea className="input min-h-16 text-base" lang="fr" autoCapitalize="sentences" value={text} onChange={(e) => setText(e.target.value)} aria-label="Ton avis sur la vidéo" placeholder="Claire ? À revoir ? (facultatif)" />
                <button type="button" className="btn-secondary w-full" onClick={() => { void rate(rating ?? 3, text.trim() || null).then(() => setReview(false)) }} aria-label="Enregistrer l’avis">Enregistrer</button>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  )
}
