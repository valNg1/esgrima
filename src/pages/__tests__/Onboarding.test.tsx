import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const o = vi.hoisted(() => ({
  signUpFighter: vi.fn(), fetchSignupMode: vi.fn(), requestPasswordReset: vi.fn(), updatePassword: vi.fn(), deleteMyAccount: vi.fn(), claimMembership: vi.fn(),
  getSession: vi.fn(), signOut: vi.fn(),
}))
vi.mock('../../lib/onboarding', async (orig) => ({ ...(await orig<typeof import('../../lib/onboarding')>()), signUpFighter: o.signUpFighter, fetchSignupMode: o.fetchSignupMode, requestPasswordReset: o.requestPasswordReset, updatePassword: o.updatePassword, deleteMyAccount: o.deleteMyAccount, claimMembership: o.claimMembership }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { getSession: o.getSession, signOut: o.signOut, signInWithPassword: vi.fn(), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }) }, rpc: vi.fn() } }))

import Signup from '../Signup'
import ForgotPassword from '../ForgotPassword'
import ResetPassword from '../ResetPassword'
import Account from '../Account'
import Login from '../Login'
import { SessionContext, type SessionState } from '../../lib/session'

beforeEach(() => { Object.values(o).forEach((f) => f.mockReset()); o.signOut.mockResolvedValue({}) })

const at = (path: string, ui: React.ReactElement, route = path) =>
  render(<MemoryRouter initialEntries={[path]}><Routes><Route path={route} element={ui} /><Route path="/login" element={<p>page login</p>} /><Route path="/" element={<p>accueil</p>} /></Routes></MemoryRouter>)

describe('Login', () => {
  it('propose création de compte et mot de passe oublié', () => {
    o.fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: true })
    at('/login', <Login />)
    expect(screen.getByRole('link', { name: /mot de passe oublié/i })).toHaveAttribute('href', '/mot-de-passe-oublie')
    expect(screen.getByRole('link', { name: /créer un compte/i })).toHaveAttribute('href', '/inscription')
  })
})

describe('Signup', () => {
  it('bêta privée : le code d’invitation est demandé', async () => {
    o.fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: true })
    at('/inscription', <Signup />)
    expect(await screen.findByLabelText(/code d.invitation/i)).toBeRequired()
  })
  it('bêta désactivée : pas de champ code', async () => {
    o.fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: false })
    at('/inscription', <Signup />)
    await screen.findByLabelText(/^email/i)
    expect(screen.queryByLabelText(/code d.invitation/i)).toBeNull()
  })
  it('inscriptions indisponibles : aucun formulaire', async () => {
    o.fetchSignupMode.mockResolvedValue({ available: false, inviteRequired: true })
    at('/inscription', <Signup />)
    expect(await screen.findByText(/pas encore ouvertes/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/^email/i)).toBeNull()
  })
  it('inscrit et annonce l’e-mail de confirmation', async () => {
    o.fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: true })
    o.signUpFighter.mockResolvedValue({ status: 'confirmation_sent' })
    at('/inscription', <Signup />)
    await userEvent.type(await screen.findByLabelText(/nom affiché/i), 'Ana')
    await userEvent.type(screen.getByLabelText(/^email/i), 'ana@x.fr')
    await userEvent.type(screen.getByLabelText(/^mot de passe/i), 'abcd1234')
    await userEvent.type(screen.getByLabelText(/code d.invitation/i), 'abc123')
    await userEvent.click(screen.getByRole('button', { name: /créer mon compte/i }))
    expect(o.signUpFighter).toHaveBeenCalledWith({ email: 'ana@x.fr', password: 'abcd1234', displayName: 'Ana', inviteCode: 'abc123' })
    expect(await screen.findByRole('status')).toHaveTextContent(/ana@x\.fr/)
    expect(screen.getByRole('status')).toHaveTextContent(/confirm/i)
  })
  it('affiche l’erreur sans exposer de détail technique', async () => {
    o.fetchSignupMode.mockResolvedValue({ available: true, inviteRequired: false })
    o.signUpFighter.mockRejectedValue(new Error('Le mot de passe doit contenir au moins 8 caractères.'))
    at('/inscription', <Signup />)
    await userEvent.type(await screen.findByLabelText(/^email/i), 'ana@x.fr')
    await userEvent.type(screen.getByLabelText(/^mot de passe/i), 'abcd1234')
    await userEvent.click(screen.getByRole('button', { name: /créer mon compte/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/8 caractères/)
  })
})

describe('ForgotPassword', () => {
  it('envoie le lien et confirme sans révéler si le compte existe', async () => {
    o.requestPasswordReset.mockResolvedValue(undefined)
    at('/mot-de-passe-oublie', <ForgotPassword />)
    await userEvent.type(screen.getByLabelText(/^email/i), 'ana@x.fr')
    await userEvent.click(screen.getByRole('button', { name: /envoyer le lien/i }))
    expect(o.requestPasswordReset).toHaveBeenCalledWith('ana@x.fr')
    expect(await screen.findByRole('status')).toHaveTextContent(/si un compte existe/i)
  })
  it('erreur d’envoi', async () => {
    o.requestPasswordReset.mockRejectedValue(new Error('Envoi impossible pour le moment. Réessaie dans quelques minutes.'))
    at('/mot-de-passe-oublie', <ForgotPassword />)
    await userEvent.type(screen.getByLabelText(/^email/i), 'ana@x.fr')
    await userEvent.click(screen.getByRole('button', { name: /envoyer le lien/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/impossible/i)
  })
})

describe('ResetPassword', () => {
  it('lien invalide ou expiré : pas de formulaire', async () => {
    o.getSession.mockResolvedValue({ data: { session: null } })
    at('/nouveau-mot-de-passe', <ResetPassword />)
    expect(await screen.findByText(/lien invalide ou expiré/i)).toBeInTheDocument()
    expect(screen.queryByLabelText(/^nouveau mot de passe/i)).toBeNull()
  })
  it('refuse deux saisies différentes', async () => {
    o.getSession.mockResolvedValue({ data: { session: { user: { id: 'u' } } } })
    at('/nouveau-mot-de-passe', <ResetPassword />)
    await userEvent.type(await screen.findByLabelText(/^nouveau mot de passe/i), 'abcd1234')
    await userEvent.type(screen.getByLabelText(/confirmer/i), 'abcd9999')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/ne correspondent pas/i)
    expect(o.updatePassword).not.toHaveBeenCalled()
  })
  it('enregistre le nouveau mot de passe', async () => {
    o.getSession.mockResolvedValue({ data: { session: { user: { id: 'u' } } } })
    o.updatePassword.mockResolvedValue(undefined)
    at('/nouveau-mot-de-passe', <ResetPassword />)
    await userEvent.type(await screen.findByLabelText(/^nouveau mot de passe/i), 'abcd1234')
    await userEvent.type(screen.getByLabelText(/confirmer/i), 'abcd1234')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    await waitFor(() => expect(o.updatePassword).toHaveBeenCalledWith('abcd1234'))
    expect(await screen.findByRole('status')).toHaveTextContent(/mot de passe modifié/i)
  })
})

describe('Account — suppression du compte et des données', () => {
  const state: SessionState = { loading: false, userId: 'u', email: 'ana@x.fr', member: { user_id: 'u', role: 'eleve', display_name: 'Ana' }, refresh: async () => {} }
  const renderAccount = () => at('/compte', <SessionContext.Provider value={state}><Account /></SessionContext.Provider>)
  it('exige la saisie de SUPPRIMER avant d’activer le bouton', async () => {
    renderAccount()
    const btn = screen.getByRole('button', { name: /supprimer définitivement/i })
    expect(btn).toBeDisabled()
    await userEvent.type(screen.getByLabelText(/tape supprimer/i), 'SUPPRIMER')
    expect(btn).toBeEnabled()
  })
  it('supprime, déconnecte et renvoie vers la connexion', async () => {
    o.deleteMyAccount.mockResolvedValue({ ok: true, authDeleted: true })
    renderAccount()
    await userEvent.type(screen.getByLabelText(/tape supprimer/i), 'SUPPRIMER')
    await userEvent.click(screen.getByRole('button', { name: /supprimer définitivement/i }))
    expect(await screen.findByText('page login')).toBeInTheDocument()
    expect(o.signOut).toHaveBeenCalled()
  })
  it.each([['staff_account', /enseignant/i], ['linked_account', /lié/i]])('refus serveur %s', async (reason, text) => {
    o.deleteMyAccount.mockResolvedValue({ ok: false, reason })
    renderAccount()
    await userEvent.type(screen.getByLabelText(/tape supprimer/i), 'SUPPRIMER')
    await userEvent.click(screen.getByRole('button', { name: /supprimer définitivement/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
    expect(o.signOut).not.toHaveBeenCalled()
  })
})
