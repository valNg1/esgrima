export type Role = 'admin' | 'dirigeant' | 'eleve'
export type GiMode = 'gi' | 'nogi' | 'both'

export interface Member {
  user_id: string
  role: Role
  display_name: string | null
  created_at?: string
}

export interface TechniqueResource {
  title: string
  url: string
}

export type TechniqueKind = 'technique' | 'variante' | 'drill' | 'enchainement'
export type ValidationStatus = 'a_valider' | 'valide'

export interface Technique {
  id: string
  owner_id: string
  code: string | null
  name: string
  name_en: string | null
  name_pt: string | null
  parent_id: string | null
  related_ids: string[]
  learned_on: string | null
  teacher: string | null
  source_context: string | null
  variants: string | null
  opponent_reactions: string | null
  validation_status: ValidationStatus
  resources: TechniqueResource[]
  category: string | null
  technique_type: TechniqueKind | null
  position_start: string | null
  position_end: string | null
  gi: GiMode | null
  description: string | null
  steps: string | null
  key_points: string | null
  original_note: string | null
  uncertain: boolean
  uncertainty_note: string | null
  video_url: string | null
  tags: string[]
  mastery: number | null
  last_reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type TechniqueDraft = Partial<Omit<Technique, 'id' | 'owner_id' | 'code' | 'created_at' | 'updated_at'>> & { name: string }

export interface NoteMerge {
  techniqueId: string
  note: string
}

export interface ReferenceTechnique {
  id: string
  name: string
  aliases: string[]
  category: string | null
  technique_type: string | null
  position_start: string | null
  description: string | null
  source_label: string | null
  source_url: string | null
  belt_level: string | null
  created_at: string
  canonical_key?: string | null
  kind?: 'technique' | 'principe'
  family?: string | null
  family_status?: 'source' | 'argumentee' | 'arbitree' | 'a_valider' | null
  position_end?: string | null
  gi?: 'gi' | 'nogi' | 'both' | null
  fundamental?: boolean | null
  pedagogical_step?: number | null
  source_family?: string | null
  evaluable?: boolean
  field_sources?: Record<string, string>
  related_ids?: string[]
  /** Fiche historique déclarée « même technique » que ces fiches du référentiel (rapprochement appliqué, sans fusion). */
  same_technique_ids?: string[]
}

export interface ReferenceReview {
  id: string
  canonical_key: string
  reference_id: string | null
  candidate_ids: string[]
  reason: string
  status: 'a_arbitrer' | 'meme_technique' | 'distinctes'
  proposed_status?: 'meme_technique' | 'distinctes' | null
  proposal?: string | null
  resolved_by: string | null
  resolved_at: string | null
  created_at: string
}

export type CrossRefRelation = 'identique' | 'variante' | 'liee'

export interface CrossRef {
  id: string
  owner_id: string
  technique_id: string
  reference_id: string
  relation: CrossRefRelation
  note: string | null
  created_at: string
}

export type SessionType = 'cours' | 'open_mat' | 'competition' | 'prive' | 'preparation'

export interface TrainingSession {
  id: string
  owner_id: string
  session_date: string
  duration_min: number | null
  session_type: SessionType
  gi: GiMode
  intensity: number | null
  rounds: number | null
  notes: string | null
  technique_ids: string[]
  created_at: string
  rating?: number | null
  rating_comment?: string | null
  rated_at?: string | null
  relaxation?: number | null
}

export type LessonStatus = 'preparation' | 'pret' | 'donne' | 'annule'

export interface Lesson {
  id: string
  owner_id: string
  title: string
  planned_date: string | null
  status: LessonStatus
  audience: string | null
  objectives: string | null
  warmup: string | null
  plan: string | null
  technique_ids: string[]
  debrief: string | null
  created_at: string
  updated_at: string
}

export interface Season {
  id: string
  owner_id: string
  label: string
  start_date: string
  end_date: string
  objectives: string | null
  created_at: string
}

export type SeasonEventKind = 'competition' | 'grade' | 'stage' | 'objectif' | 'autre'
export type SeasonEventStatus = 'prevu' | 'fait' | 'annule'

export interface SeasonEvent {
  id: string
  owner_id: string
  season_id: string | null
  event_date: string
  kind: SeasonEventKind
  title: string
  status: SeasonEventStatus
  result: string | null
  notes: string | null
  created_at: string
}

export type ChainKind = 'enchainement' | 'reaction' | 'contre' | 'sortie'

export interface ChainLink {
  id: string
  owner_id: string
  from_technique_id: string
  to_technique_id: string
  kind: ChainKind
  trigger_text: string | null
  note: string | null
  created_at: string
}

export interface ActionItem {
  id: string
  owner_id: string
  title: string
  due_date: string | null
  done: boolean
  source: string
  created_at: string
}

export type ResourceKind = 'youtube' | 'link' | 'photo' | 'pdf' | 'note'

export interface Resource {
  id: string
  owner_id: string
  kind: ResourceKind
  title: string
  url: string | null
  storage_path: string | null
  note_text: string | null
  mime_type: string | null
  size_bytes: number | null
  rating: number | null
  rating_comment: string | null
  rated_at: string | null
  created_at: string
}

export interface ResourceLink {
  resource_id: string
  technique_id: string
  owner_id: string
  created_at: string
}

export type ExperienceContext = 'cours' | 'drill' | 'randori' | 'competition'
export type ExperienceFeeling = 'reussi' | 'partiel' | 'difficulte'

/** P0 07/12 : autoévaluation d'une technique (profil), distincte des expériences : aucun point. */
export interface TechniqueAssessment {
  user_id: string
  technique_id: string
  efficacy: number | null
  /** Facilité (1 très difficile à 5 très facile), axe de l'arbitrage du 09/12/2026. */
  ease?: number | null
  /** Expérience en combat (jalons 1 à 5), axe de l'arbitrage du 09/12/2026. */
  experience?: number | null
  /** Ancienne note conservée, hors calcul depuis le 09/12/2026. */
  difficulty: number | null
  /** Ancienne note conservée, hors calcul depuis le 09/12/2026. */
  preference: number | null
  updated_at: string
}

export interface Experience {
  id: string
  owner_id: string
  technique_id: string
  session_id: string | null
  experienced_on: string
  context: ExperienceContext
  feeling: ExperienceFeeling
  /** Ancienne note générique : conservée, jamais assimilée à l'efficacité ou à la préférence (ARB-01). */
  rating: number | null
  /** ARB-01 : trois notes indépendantes (1-5). */
  efficacy?: number | null
  difficulty?: number | null
  preference?: number | null
  comment: string | null
  created_at: string
}

export interface WeeklyVolume {
  owner_id: string
  week_start: string
  hours: number
  updated_at: string
}

export interface GiftItem {
  id: string
  external_key: string
  category: string
  title: string
  teaser: string | null
  body: string
  media_url: string | null
  source_label: string | null
  source_url: string | null
  tags: string[]
  families: string[]
  status: 'brouillon' | 'valide'
  is_test: boolean
  created_at: string
}

export interface GiftEvent {
  id: string
  owner_id: string
  event_key: string
  gift_id: string | null
  created_at: string
  opened_at: string | null
}

export interface GiftMark {
  owner_id: string
  gift_id: string
  favorite: boolean
  viewed_at: string | null
}
