import type { Resource, ResourceKind, ResourceLink } from '../types'
import { isHttpUrl, videoEmbedUrl } from './resources'

export const MAX_FILE_BYTES = 10 * 1024 * 1024

export function classifyUrl(raw: string): 'youtube' | 'link' | null {
  const url = raw.trim()
  if (!isHttpUrl(url)) return null
  return videoEmbedUrl(url) ? 'youtube' : 'link' // « youtube » = type historique « vidéo intégrable » (aucune migration)
}

export function classifyFile(f: { type: string; size: number; name: string }): { kind: Extract<ResourceKind, 'photo' | 'pdf' | 'note'> } | { error: string } {
  if (f.type.startsWith('video/')) return { error: 'Vidéo trop lourde pour l’import : colle plutôt un lien (YouTube, Drive…).' }
  const isNote = f.type.startsWith('text/') || /\.(txt|md)$/i.test(f.name)
  if (f.size > MAX_FILE_BYTES) return { error: 'Fichier trop lourd (10 Mo max).' }
  if (f.type.startsWith('image/')) return { kind: 'photo' }
  if (f.type === 'application/pdf') return { kind: 'pdf' }
  if (isNote) return { kind: 'note' }
  return { error: 'Formats acceptés : photo, PDF ou note texte.' }
}

export function storagePath(uid: string, filename: string, id: string): string {
  const clean = filename.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/-+/g, '-').replace(/^-|-(?=\.)|-$/g, '')
  return `${uid}/${id}-${clean || 'fichier'}`
}

export function resourcesOf(techniqueId: string, resources: Resource[], links: ResourceLink[]): Resource[] {
  const ids = new Set(links.filter((l) => l.technique_id === techniqueId).map((l) => l.resource_id))
  return resources.filter((r) => ids.has(r.id)).sort((a, b) => b.created_at.localeCompare(a.created_at))
}

export function attachableResources(techniqueId: string, resources: Resource[], links: ResourceLink[]): Resource[] {
  const ids = new Set(links.filter((l) => l.technique_id === techniqueId).map((l) => l.resource_id))
  return resources.filter((r) => !ids.has(r.id))
}

export function resourceLabel(r: Resource): string {
  if (r.title.trim()) return r.title.trim()
  if (r.kind === 'note' && r.note_text) {
    const t = r.note_text.trim().replace(/\s+/g, ' ')
    if (t.length <= 34) return t
    return `${t.slice(0, 34).replace(/\s+\S*$/, '')}…`
  }
  if (r.storage_path) return r.storage_path.split('/').pop()!.replace(/^[^-]+-/, '')
  if (r.url) return new URL(r.url).hostname.replace(/^www\./, '')
  return 'Ressource'
}

export function extractUrl(text: string): string | null {
  const m = text.match(/https?:\/\/[^\s<>"']+/i) ?? text.match(/(?:^|\s)((?:www\.|youtu\.be\/|youtube\.com\/|m\.youtube\.com\/)[^\s<>"']+)/i)
  if (!m) return null
  let url = (m[1] ?? m[0]).trim()
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`
  url = url.replace(/[).,;:!?»]+$/, '')
  return isHttpUrl(url) ? url : null
}
