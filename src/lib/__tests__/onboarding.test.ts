import { describe, it, expect, vi, beforeEach } from 'vitest'

const signUp = vi.fn()
const reset = vi.fn()
const updateUser = vi.fn()
const rpc = vi.fn()
vi.mock('../supabase', () => ({
  supabase: { auth: { signUp: (...a: unknown[]) => signUp(...a), resetPasswordForEmail: (...a: unknown[]) => reset(...a), updateUser: (...a: unknown[]) => updateUser(...a) }, rpc: (...a: unknown[]) => rpc(...a) },
}))

import { claimMembership, deleteMyAccount, fetchSignupMode, requestPasswordReset, signUpFighter, updatePassword, validatePassword } from '../onboarding'

beforeEach(() => { signUp.mockReset(); reset.mockReset(); updateUser.mockReset(); rpc.mockReset() })

describe('validatePassword', () => {
  it('refuse moins de 8 caractères', () => expect(validatePassword('abc123')).toMatch(/8 caractères/))
  it('accepte 8 caractères ou plus', () => expect(validatePassword('abcd1234')).toBeNull())
})

describe('signUpFighter', () => {
  it('inscrit avec e-mail, mot de passe, nom, code et marque ESGRIMA dans les métadonnées', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u' } }, error: null })
    const out = await signUpFighter({ email: ' A@B.c ', password: 'abcd1234', displayName: ' Ana ', inviteCode: ' abc123xyz ' })
    expect(signUp).toHaveBeenCalledWith({
      email: 'A@B.c', password: 'abcd1234',
      options: { emailRedirectTo: `${window.location.origin}/`, data: { app: 'esgrima', display_name: 'Ana', invite_code: 'ABC123XYZ' } },
    })
    expect(out).toEqual({ status: 'confirmation_sent' })
  })
  it('sans code, n’envoie pas invite_code', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u' } }, error: null })
    await signUpFighter({ email: 'a@b.c', password: 'abcd1234', displayName: '' })
    const arg = signUp.mock.calls[0][0] as { options: { data: Record<string, unknown> } }
    expect(arg.options.data).toEqual({ app: 'esgrima' })
  })
  it('session immédiate : status signed_in', async () => {
    signUp.mockResolvedValue({ data: { session: { access_token: 't' }, user: { id: 'u' } }, error: null })
    expect(await signUpFighter({ email: 'a@b.c', password: 'abcd1234', displayName: '' })).toEqual({ status: 'signed_in' })
  })
  it('refuse un mot de passe trop court sans appeler Supabase', async () => {
    await expect(signUpFighter({ email: 'a@b.c', password: 'court', displayName: '' })).rejects.toThrow(/8 caractères/)
    expect(signUp).not.toHaveBeenCalled()
  })
  it('compte déjà existant (identities vide) : même réponse que le succès, sans révéler l’existence', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: { id: 'u', identities: [] } }, error: null })
    expect(await signUpFighter({ email: 'a@b.c', password: 'abcd1234', displayName: '' })).toEqual({ status: 'confirmation_sent' })
  })
  it('erreur Supabase : message utilisateur', async () => {
    signUp.mockResolvedValue({ data: { session: null, user: null }, error: { message: 'rate limit', status: 429 } })
    await expect(signUpFighter({ email: 'a@b.c', password: 'abcd1234', displayName: '' })).rejects.toThrow(/réessaie/i)
  })
})

describe('fetchSignupMode', () => {
  it('inscriptions ouvertes en bêta privée : code requis', async () => {
    rpc.mockResolvedValue({ data: { enabled: true, invite_required: true }, error: null })
    expect(await fetchSignupMode()).toEqual({ available: true, inviteRequired: true })
    expect(rpc).toHaveBeenCalledWith('esg_signup_mode')
  })
  it('bêta désactivée : code non requis', async () => {
    rpc.mockResolvedValue({ data: { enabled: true, invite_required: false }, error: null })
    expect(await fetchSignupMode()).toEqual({ available: true, inviteRequired: false })
  })
  it('inscriptions fermées côté serveur : indisponible', async () => {
    rpc.mockResolvedValue({ data: { enabled: false, invite_required: true }, error: null })
    expect(await fetchSignupMode()).toEqual({ available: false, inviteRequired: true })
  })
  it('réponse sans champ enabled : fermé par défaut', async () => {
    rpc.mockResolvedValue({ data: { invite_required: true }, error: null })
    expect((await fetchSignupMode()).available).toBe(false)
  })
  it('fonction absente ou erreur : inscription indisponible, code requis par prudence', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'function not found' } })
    expect(await fetchSignupMode()).toEqual({ available: false, inviteRequired: true })
  })
})

describe('claimMembership', () => {
  it('appelle la fonction serveur avec le code', async () => {
    rpc.mockResolvedValue({ data: 'eleve', error: null })
    expect(await claimMembership('abc')).toEqual({ ok: true, role: 'eleve' })
    expect(rpc).toHaveBeenCalledWith('esg_claim_membership', { p_code: 'abc' })
  })
  it('sans code : p_code null (le serveur lit les métadonnées)', async () => {
    rpc.mockResolvedValue({ data: 'eleve', error: null })
    await claimMembership()
    expect(rpc).toHaveBeenCalledWith('esg_claim_membership', { p_code: null })
  })
  it.each([['invalid_invite'], ['email_not_confirmed'], ['not_authenticated'], ['signup_closed'], ['signup_rate_limited']])('erreur %s', async (reason) => {
    rpc.mockResolvedValue({ data: null, error: { message: reason } })
    expect(await claimMembership('x')).toEqual({ ok: false, reason })
  })
  it('erreur inconnue : reason unknown', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'boom' } })
    expect(await claimMembership('x')).toEqual({ ok: false, reason: 'unknown' })
  })
})

describe('mot de passe oublié / nouveau mot de passe', () => {
  it('envoie le lien vers /nouveau-mot-de-passe', async () => {
    reset.mockResolvedValue({ error: null })
    await requestPasswordReset(' a@b.c ')
    expect(reset).toHaveBeenCalledWith('a@b.c', { redirectTo: `${window.location.origin}/nouveau-mot-de-passe` })
  })
  it('met à jour le mot de passe après validation', async () => {
    updateUser.mockResolvedValue({ error: null })
    await updatePassword('abcd1234')
    expect(updateUser).toHaveBeenCalledWith({ password: 'abcd1234' })
  })
  it('refuse un mot de passe trop court', async () => {
    await expect(updatePassword('court')).rejects.toThrow(/8 caractères/)
    expect(updateUser).not.toHaveBeenCalled()
  })
})

describe('deleteMyAccount', () => {
  it('appelle la fonction serveur', async () => {
    rpc.mockResolvedValue({ data: { data_deleted: true, auth_deleted: true }, error: null })
    expect(await deleteMyAccount()).toEqual({ ok: true, authDeleted: true })
    expect(rpc).toHaveBeenCalledWith('esg_delete_my_account')
  })
  it.each([['staff_account'], ['linked_account'], ['not_member']])('refus %s', async (reason) => {
    rpc.mockResolvedValue({ data: null, error: { message: reason } })
    expect(await deleteMyAccount()).toEqual({ ok: false, reason })
  })
})
