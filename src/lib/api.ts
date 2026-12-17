import { supabase } from './supabase'
import { asPractitioner } from './practitioner'
import type { GiftItem, Member, Role } from '../types'
import type { GiftImportItem } from './gifts'
import { isRole } from './roles'
import { includeTestContent } from './env'

export const TABLES = {
  members: 'esg_members',
  techniques: 'esg_techniques',
  references: 'esg_reference_techniques',
  crossRefs: 'esg_cross_refs',
  referenceReviews: 'esg_reference_reviews',
  sessions: 'esg_sessions',
  sessionReports: 'esg_session_reports',
  lessons: 'esg_lessons',
  seasons: 'esg_seasons',
  events: 'esg_season_events',
  chains: 'esg_chain_links',
  actions: 'esg_actions',
  resources: 'esg_resources',
  resourceLinks: 'esg_resource_links',
  experiences: 'esg_experiences',
  weeklyVolume: 'esg_weekly_volume',
  giftCatalog: 'esg_gift_catalog',
  giftEvents: 'esg_gift_events',
  giftMarks: 'esg_gift_marks',
  assessments: 'esg_technique_assessments',
  practitionerProfiles: 'esg_practitioner_profiles',
  followedChannels: 'esg_followed_channels',
  followedVideos: 'esg_followed_videos',
  progressSnapshots: 'esg_progress_snapshots',
} as const

const BUCKET = 'esgrima'

export type TableKey = keyof typeof TABLES

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message)
}

export async function listRows<T>(key: TableKey, opts: { order?: string; ascending?: boolean } = {}): Promise<T[]> {
  let q = supabase.from(TABLES[key]).select('*')
  if (opts.order) q = q.order(opts.order, { ascending: opts.ascending ?? true })
  const { data, error } = await q
  fail(error)
  const rows = (data ?? []) as T[]
  return key === 'sessions' || key === 'experiences' ? (await asPractitioner(rows as { owner_id: string }[])) as T[] : rows
}

export async function insertRow<T>(key: TableKey, row: object): Promise<T> {
  const { data, error } = await supabase.from(TABLES[key]).insert(row).select().single()
  fail(error)
  return data as T
}

export async function insertRows<T>(key: TableKey, rows: object[]): Promise<T[]> {
  if (!rows.length) return []
  const { data, error } = await supabase.from(TABLES[key]).insert(rows).select()
  fail(error)
  return (data ?? []) as T[]
}

export async function updateRow<T>(key: TableKey, id: string, patch: object): Promise<T> {
  const { data, error } = await supabase.from(TABLES[key]).update(patch).eq('id', id).select().single()
  fail(error)
  return data as T
}

export async function deleteRow(key: TableKey, id: string): Promise<void> {
  const { error } = await supabase.from(TABLES[key]).delete().eq('id', id)
  fail(error)
}

export async function fetchMyMember(): Promise<Member | null> {
  const { data: auth } = await supabase.auth.getUser()
  const uid = auth.user?.id
  if (!uid) return null
  const { data, error } = await supabase.from(TABLES.members).select('*').eq('user_id', uid).maybeSingle()
  fail(error)
  if (!data || !isRole((data as { role?: unknown }).role)) return null
  return data as Member
}

export interface MemberRow extends Member {
  email: string
}

export async function listMembers(): Promise<MemberRow[]> {
  const { data, error } = await supabase.rpc('esg_list_members')
  fail(error)
  return (data ?? []) as MemberRow[]
}

export async function upsertMember(email: string, role: Role, displayName?: string): Promise<string> {
  const { data, error } = await supabase.rpc('esg_upsert_member', { p_email: email, p_role: role, p_display_name: displayName ?? null })
  fail(error)
  return data as string
}

export async function deleteWhere(key: TableKey, match: Record<string, string>): Promise<void> {
  let q = supabase.from(TABLES[key]).delete()
  for (const [k, v] of Object.entries(match)) q = q.eq(k, v)
  const { error } = await q
  fail(error)
}

export async function uploadFile(path: string, file: Blob): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: false, contentType: file.type })
  fail(error)
}

export async function removeFile(path: string): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).remove([path])
  fail(error)
}

export async function signedFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrl(path, 3600)
  fail(error)
  return (data as { signedUrl: string }).signedUrl
}

/** ESG-0102 — instantané mensuel réel du score Road to Black Belt (un par mois et par combattant). */
export async function saveProgressSnapshot(month: string, score: number, stage: string): Promise<void> {
  const { error } = await supabase.from(TABLES.progressSnapshots).upsert({ month, score, stage, computed_at: new Date().toISOString() }, { onConflict: 'owner_id,month' })
  if (error) throw error
}

export async function saveWeeklyHours(weekStart: string, hours: number): Promise<void> {
  const { error } = await supabase.from(TABLES.weeklyVolume).upsert({ week_start: weekStart, hours, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,week_start' })
  fail(error)
}

export async function fetchStaffIds(): Promise<string[]> {
  const { data, error } = await supabase.rpc('esg_staff_ids')
  fail(error)
  return (data ?? []) as string[]
}

export interface GrantResult { event_id: string; gift_id: string | null; created: boolean }

export async function grantGift(eventKey: string): Promise<GrantResult | null> {
  const { data, error } = await supabase.rpc('esg_grant_gift', { p_event_key: eventKey, p_include_test: includeTestContent() })
  fail(error)
  const rows = (data ?? []) as GrantResult[]
  return rows[0] ?? null
}

export async function fetchGift(id: string): Promise<GiftItem | null> {
  const { data, error } = await supabase.from(TABLES.giftCatalog).select('*').eq('id', id).maybeSingle()
  fail(error)
  return (data ?? null) as GiftItem | null
}

export async function openGift(eventId: string): Promise<void> {
  const { error } = await supabase.from(TABLES.giftEvents).update({ opened_at: new Date().toISOString() }).eq('id', eventId).is('opened_at', null)
  fail(error)
}

export async function importGifts(items: GiftImportItem[], isTest: boolean): Promise<void> {
  const rows = items.map((i) => ({ ...i, is_test: isTest, updated_at: new Date().toISOString() }))
  const { error } = await supabase.from(TABLES.giftCatalog).upsert(rows, { onConflict: 'external_key' })
  fail(error)
}

export async function setGiftFavorite(giftId: string, favorite: boolean): Promise<void> {
  const { error } = await supabase.from(TABLES.giftMarks).upsert({ gift_id: giftId, favorite, updated_at: new Date().toISOString() }, { onConflict: 'owner_id,gift_id' })
  fail(error)
}

export async function markGiftViewed(giftId: string): Promise<void> {
  const { error } = await supabase.from(TABLES.giftMarks).upsert({ gift_id: giftId, viewed_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { onConflict: 'owner_id,gift_id' })
  fail(error)
}

/** P0 07/12 : autoévaluation depuis le profil — un champ écrit atomiquement (RPC esg_assess_technique, RLS appliquée). */
type AssessField = 'ease' | 'efficacy' | 'experience' | 'difficulty' | 'preference'
export async function assessTechnique(techniqueId: string, field: AssessField, value: number): Promise<void> {
  const { data, error } = await supabase.rpc('esg_assess_technique', { p_technique: techniqueId, p_field: field, p_value: value })
  fail(error)
  if (!data) throw new Error('Note non enregistrée')
}

/** ESG-0055 + arbitrage du 09/12 : enregistre les trois axes (champ par champ, atomique) puis relit la ligne en base. */
export async function saveAssessment(techniqueId: string, values: Partial<Record<'ease' | 'efficacy' | 'experience', number | null>>): Promise<Record<'ease' | 'efficacy' | 'experience', number | null>> {
  for (const field of ['ease', 'efficacy', 'experience'] as const) {
    const v = values[field]
    if (v != null) await assessTechnique(techniqueId, field, v)
  }
  const { data, error } = await supabase.from(TABLES.assessments).select('ease, efficacy, experience').eq('technique_id', techniqueId).maybeSingle()
  fail(error)
  if (!data) throw new Error('Évaluation introuvable après enregistrement')
  const row = data as Record<string, number | null>
  return { ease: row.ease ?? null, efficacy: row.efficacy ?? null, experience: row.experience ?? null }
}

export async function saveSessionReport(
  sessionId: string,
  body: string,
  events: import('./sessionReport').ReportEvent[],
  expectedRevision: number | null,
): Promise<import('./sessionReport').SessionReport> {
  const { data, error } = await supabase.rpc('esg_save_session_report', {
    p_session_id: sessionId, p_body: body, p_events: events, p_expected_revision: expectedRevision,
  })
  fail(error)
  return data as import('./sessionReport').SessionReport
}

export async function saveDeclaredGrade(belt: import('./belts').Belt | null): Promise<void> {
  const { error } = await supabase.from(TABLES.practitionerProfiles).upsert({ belt })
  fail(error)
}

export async function saveProfileStrengths(strengths: string[]): Promise<void> {
  const { error } = await supabase.from(TABLES.practitionerProfiles).upsert({ strengths })
  fail(error)
}

export type ReferenceImportResult = { inserted: number; linked: number; updated: number; unchanged: number; new_reviews: number; total: number; open_reviews: number }

/** ESG-0062 — Import idempotent du corpus (fonction esg_import_reference, réservée au staff). */
export async function importReference(entries: unknown[]): Promise<ReferenceImportResult> {
  const { data, error } = await supabase.rpc('esg_import_reference', { p_entries: entries })
  fail(error)
  return data as ReferenceImportResult
}

export async function saveAvatarMorphotype(morphotype: import('./avatars').Morphotype): Promise<void> {
  const { error } = await supabase.from(TABLES.practitionerProfiles).upsert({ avatar_morphotype: morphotype })
  fail(error)
}
