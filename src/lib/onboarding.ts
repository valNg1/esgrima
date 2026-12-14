import { supabase } from './supabase'
import { authRedirects } from './appUrls'

const MIN_PASSWORD = 8

export function validatePassword(password: string): string | null {
  return password.length >= MIN_PASSWORD ? null : `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`
}

function normalizeCode(code: string | undefined | null): string {
  return (code ?? '').trim().toUpperCase()
}

export interface SignUpInput { email: string; password: string; displayName: string; inviteCode?: string }

export async function signUpFighter(input: SignUpInput): Promise<{ status: 'confirmation_sent' | 'signed_in' }> {
  const weak = validatePassword(input.password)
  if (weak) throw new Error(weak)
  const data: Record<string, string> = { app: 'esgrima' }
  const name = input.displayName.trim()
  if (name) data.display_name = name
  const code = normalizeCode(input.inviteCode)
  if (code) data.invite_code = code
  const { data: out, error } = await supabase.auth.signUp({
    email: input.email.trim(),
    password: input.password,
    options: { emailRedirectTo: authRedirects().confirm, data },
  })
  if (error) throw new Error('Inscription impossible pour le moment. Vérifie les informations et réessaie dans quelques minutes.')
  return { status: out.session ? 'signed_in' : 'confirmation_sent' }
}

export async function fetchSignupMode(): Promise<{ available: boolean; inviteRequired: boolean }> {
  const { data, error } = await supabase.rpc('esg_signup_mode')
  if (error || !data) return { available: false, inviteRequired: true }
  const d = data as { enabled?: boolean; invite_required?: boolean }
  return { available: d.enabled === true, inviteRequired: d.invite_required !== false }
}

const CLAIM_REASONS = ['invalid_invite', 'email_not_confirmed', 'not_authenticated', 'signup_closed', 'signup_rate_limited'] as const
export type ClaimFailure = (typeof CLAIM_REASONS)[number] | 'unknown'

export async function claimMembership(code?: string): Promise<{ ok: true; role: string } | { ok: false; reason: ClaimFailure }> {
  const { data, error } = await supabase.rpc('esg_claim_membership', { p_code: code ?? null })
  if (error) return { ok: false, reason: CLAIM_REASONS.find((r) => error.message.includes(r)) ?? 'unknown' }
  return { ok: true, role: String(data) }
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirects().reset })
  if (error) throw new Error('Envoi impossible pour le moment. Réessaie dans quelques minutes.')
}

export async function updatePassword(password: string): Promise<void> {
  const weak = validatePassword(password)
  if (weak) throw new Error(weak)
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw new Error('Mot de passe non modifié. Le lien a peut-être expiré : demande-en un nouveau.')
}

const DELETE_REASONS = ['staff_account', 'linked_account', 'not_member', 'not_authenticated'] as const
export type DeleteFailure = (typeof DELETE_REASONS)[number] | 'unknown'

export async function deleteMyAccount(): Promise<{ ok: true; authDeleted: boolean } | { ok: false; reason: DeleteFailure }> {
  const { data, error } = await supabase.rpc('esg_delete_my_account')
  if (error) return { ok: false, reason: DELETE_REASONS.find((r) => error.message.includes(r)) ?? 'unknown' }
  return { ok: true, authDeleted: (data as { auth_deleted?: boolean }).auth_deleted === true }
}
