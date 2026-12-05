import type { Resource, ResourceLink, Technique, WeeklyVolume } from '../types'

export type StaffIds = ReadonlySet<string> | null

export function libraryTechniques(rows: Technique[], me: string, staff: StaffIds): Technique[] {
  return rows.filter((t) => t.owner_id === me || (!!staff && staff.has(t.owner_id)))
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
