import type { Resource, ResourceLink, Technique, WeeklyVolume } from '../types'

export type StaffIds = ReadonlySet<string> | null

export function libraryTechniques(rows: Technique[], me: string, staff: StaffIds): Technique[] {
  return rows.filter((t) => t.owner_id === me || (!!staff && staff.has(t.owner_id)))
}

export function matrixCrossRefs<T extends { owner_id: string; technique_id: string; reference_id: string }>(rows: T[], me: string, staff: StaffIds): T[] {
  const kept = rows.filter((r) => r.owner_id === me || (!!staff && staff.has(r.owner_id) && r.owner_id !== me))
  const ordered = [...kept.filter((r) => r.owner_id === me), ...kept.filter((r) => r.owner_id !== me)]
  const seen = new Set<string>()
  const out = ordered.filter((r) => { const k = `${r.technique_id}|${r.reference_id}`; if (seen.has(k)) return false; seen.add(k); return true })
  return rows.filter((r) => out.includes(r))
}

export function isOwner(row: { owner_id: string }, me: string | undefined): boolean {
  return !!me && row.owner_id === me
}

export function sharedResourcesFor(techniqueId: string, resources: Resource[], links: ResourceLink[], me: string, staff: StaffIds): Resource[] {
  if (!staff) return []
  const ids = new Set(links.filter((l) => l.technique_id === techniqueId && l.owner_id !== me && staff.has(l.owner_id)).map((l) => l.resource_id))
  return resources.filter((r) => ids.has(r.id) && r.owner_id !== me && staff.has(r.owner_id))
}

export function collectiveVolumes(rows: WeeklyVolume[], staff: StaffIds): WeeklyVolume[] {
  if (!staff) return []
  const byWeek = new Map<string, WeeklyVolume>()
  for (const v of rows) {
    if (!staff.has(v.owner_id)) continue
    const cur = byWeek.get(v.week_start)
    if (!cur || v.updated_at > cur.updated_at) byWeek.set(v.week_start, v)
  }
  return [...byWeek.values()]
}
