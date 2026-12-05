import { useEffect, useState } from 'react'
import type { Resource } from '../types'
import { resourceLabel } from '../lib/resourceLibrary'
import { youtubeEmbedUrl } from '../lib/resources'

export default function TeacherResources({ items, getFileUrl }: { items: Resource[]; getFileUrl: (path: string) => Promise<string> }) {
  return (
    <section aria-label="Du professeur" className="mb-5">
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-[0.15em] text-brand-green">🥋 Du professeur</h2>
      <ul className="space-y-3">
        {items.map((r) => <TeacherCard key={r.id} r={r} getFileUrl={getFileUrl} />)}
      </ul>
    </section>
  )
}

function TeacherCard({ r, getFileUrl }: { r: Resource; getFileUrl: (path: string) => Promise<string> }) {
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  const embed = r.url ? youtubeEmbedUrl(r.url) : null
  const label = resourceLabel(r)
  useEffect(() => {
    let active = true
    if (r.storage_path) getFileUrl(r.storage_path).then((u) => { if (active) setFileUrl(u) }).catch(() => {})
    return () => { active = false }
  }, [r.storage_path, getFileUrl])
  return (
    <li className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-brand-green/30">
      {embed && <div className="aspect-video bg-black"><iframe className="h-full w-full" src={embed} title={`Vidéo : ${label}`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" /></div>}
      {r.kind === 'photo' && fileUrl && <img src={fileUrl} alt={label} className="max-h-80 w-full bg-stone-100 object-contain" />}
      <div className="p-3 text-sm">
        {r.kind === 'note' ? <p className="whitespace-pre-wrap text-[15px]">{r.note_text}</p>
          : r.kind === 'pdf' ? (fileUrl ? <a className="font-medium text-brand-blue underline" href={fileUrl} target="_blank" rel="noreferrer">📄 {label}</a> : <span>📄 {label}</span>)
          : r.kind === 'photo' ? <p className="text-stone-500">{label}</p>
          : <a className="font-medium text-brand-blue underline" href={r.url ?? '#'} target="_blank" rel="noreferrer">{embed ? '▶ ' : '🔗 '}{label} ↗</a>}
      </div>
    </li>
  )
}
