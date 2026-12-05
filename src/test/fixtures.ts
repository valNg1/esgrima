import type { Experience, GiftEvent, GiftItem, Resource, Technique, TrainingSession, Lesson, SeasonEvent, Season, ChainLink, ReferenceTechnique, ActionItem } from '../types'

export function tech(p: Partial<Technique> & { id: string; name: string }): Technique {
  return {
    owner_id: 'u1', code: null, name_en: null, name_pt: null, parent_id: null, related_ids: [], learned_on: null, teacher: null, source_context: null, variants: null, opponent_reactions: null, validation_status: 'a_valider', resources: [], category: null, technique_type: null, position_start: null, position_end: null, gi: 'both',
    description: null, steps: null, key_points: null, original_note: null, uncertain: false, uncertainty_note: null,
    video_url: null, tags: [], mastery: null, last_reviewed_at: null, created_at: '2026-11-01T00:00:00Z',
    updated_at: '2026-11-01T00:00:00Z', ...p,
  }
}
export function session(p: Partial<TrainingSession> & { id: string; session_date: string }): TrainingSession {
  return { owner_id: 'u1', duration_min: 90, session_type: 'cours', gi: 'gi', intensity: 3, rounds: 5, notes: null, technique_ids: [], created_at: p.session_date, ...p }
}
export function lesson(p: Partial<Lesson> & { id: string; title: string }): Lesson {
  return { owner_id: 'u1', planned_date: null, status: 'preparation', audience: null, objectives: null, warmup: null, plan: null, technique_ids: [], debrief: null, created_at: '2026-11-01T00:00:00Z', updated_at: '2026-11-01T00:00:00Z', ...p }
}
export function event(p: Partial<SeasonEvent> & { id: string; event_date: string; title: string }): SeasonEvent {
  return { owner_id: 'u1', season_id: null, kind: 'competition', status: 'prevu', result: null, notes: null, created_at: '2026-11-01T00:00:00Z', ...p }
}
export function season(p: Partial<Season> & { id: string; start_date: string; end_date: string }): Season {
  return { owner_id: 'u1', label: 'Saison', objectives: null, created_at: '2026-09-01T00:00:00Z', ...p }
}
export function link(p: Partial<ChainLink> & { id: string; from_technique_id: string; to_technique_id: string }): ChainLink {
  return { owner_id: 'u1', kind: 'enchainement', trigger_text: null, note: null, created_at: '2026-11-01T00:00:00Z', ...p }
}
export function ref(p: Partial<ReferenceTechnique> & { id: string; name: string }): ReferenceTechnique {
  return { aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: null, created_at: '2026-11-01T00:00:00Z', ...p }
}
export function action(p: Partial<ActionItem> & { id: string; title: string }): ActionItem {
  return { owner_id: 'u1', due_date: null, done: false, source: 'manuel', created_at: '2026-11-01T00:00:00Z', ...p }
}
export function experience(p: Partial<Experience> & { id: string; technique_id: string }): Experience {
  return { owner_id: 'u1', session_id: null, experienced_on: '2026-12-04', context: 'cours', feeling: 'reussi', rating: null, comment: null, created_at: '2026-12-04T10:00:00Z', ...p }
}
export function resource(p: Partial<Resource> & { id: string }): Resource {
  return { owner_id: 'u1', kind: 'link', title: '', url: 'https://example.org', storage_path: null, note_text: null, mime_type: null, size_bytes: null, rating: null, rating_comment: null, rated_at: null, created_at: '2026-12-04T10:00:00Z', ...p }
}
export function gift(p: Partial<GiftItem> & { id: string; title: string }): GiftItem {
  return { external_key: p.id, category: 'anecdote', teaser: null, body: 'Texte', media_url: null, source_label: null, source_url: null, tags: [], families: [], status: 'valide', is_test: false, created_at: '2026-12-05T10:00:00Z', ...p }
}
export function giftEvent(p: Partial<GiftEvent> & { id: string }): GiftEvent {
  return { owner_id: 'u1', event_key: `experience:${p.id}`, gift_id: null, created_at: '2026-12-05T10:00:00Z', opened_at: null, ...p }
}
