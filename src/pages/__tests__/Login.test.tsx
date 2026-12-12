import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

const signIn = vi.fn()
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword: (...a: unknown[]) => signIn(...a) } } }))

import Login from '../Login'

beforeEach(() => signIn.mockReset())

describe('Login', () => {
  it('connecte avec email et mot de passe', async () => {
    signIn.mockResolvedValue({ error: null })
    render(<MemoryRouter><Login /></MemoryRouter>)
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.c')
    await userEvent.type(screen.getByLabelText(/mot de passe/i), 'secret')
    await userEvent.click(screen.getByRole('button', { name: /se connecter/i }))
    expect(signIn).toHaveBeenCalledWith({ email: 'a@b.c', password: 'secret' })
  })
  it('affiche une erreur générique en cas d’échec', async () => {
    signIn.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    render(<MemoryRouter><Login /></MemoryRouter>)
    await userEvent.type(screen.getByLabelText(/email/i), 'a@b.c')
    await userEvent.type(screen.getByLabelText(/mot de passe/i), 'bad')
    await userEvent.click(screen.getByRole('button', { name: /se connecter/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/identifiants incorrects/i)
  })
  it('propose l’inscription (bêta privée sur code) et le mot de passe oublié', () => {
    render(<MemoryRouter><Login /></MemoryRouter>)
    expect(screen.getByRole('link', { name: /créer un compte/i })).toHaveAttribute('href', '/inscription')
    expect(screen.getByRole('link', { name: /mot de passe oublié/i })).toHaveAttribute('href', '/mot-de-passe-oublie')
  })
})
