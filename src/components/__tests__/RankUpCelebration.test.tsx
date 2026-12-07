// Lot A : animation valorisante au franchissement d'une barrette ou d'un statut, jamais rejouée à chaque connexion.
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RankUpCelebration from '../RankUpCelebration'
import { rankOf } from '../../lib/rank'

beforeEach(() => localStorage.clear())

describe('Célébration de franchissement', () => {
  it('première visite : aucun rejeu des paliers déjà acquis, l’état est mémorisé', () => {
    render(<RankUpCelebration userId="u1" rank={rankOf(1500)} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(localStorage.getItem('esgrima-rank-seen:u1')).toBe(String(rankOf(1500).key))
  })
  it('nouvelle barrette : animation affichée une seule fois', async () => {
    localStorage.setItem('esgrima-rank-seen:u1', String(rankOf(200).key))
    const { unmount } = render(<RankUpCelebration userId="u1" rank={rankOf(250)} />)
    const d = screen.getByRole('dialog', { name: /nouvelle barrette/i })
    expect(d).toHaveTextContent('Contender I')
    await userEvent.click(screen.getByRole('button', { name: /continuer/i }))
    expect(screen.queryByRole('dialog')).toBeNull()
    unmount()
    render(<RankUpCelebration userId="u1" rank={rankOf(250)} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('nouveau statut : message de statut', () => {
    localStorage.setItem('esgrima-rank-seen:u1', String(rankOf(1100).key))
    render(<RankUpCelebration userId="u1" rank={rankOf(1250)} />)
    expect(screen.getByRole('dialog', { name: /nouveau statut/i })).toHaveTextContent('Prospect')
  })
  it('aucune animation en cas de baisse (correction de données)', () => {
    localStorage.setItem('esgrima-rank-seen:u1', String(rankOf(2000).key))
    render(<RankUpCelebration userId="u1" rank={rankOf(500)} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('comptes isolés : la mémoire est propre à chaque compte', () => {
    localStorage.setItem('esgrima-rank-seen:u2', String(rankOf(200).key))
    render(<RankUpCelebration userId="u1" rank={rankOf(250)} />)
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
