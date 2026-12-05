import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { gift } from '../../test/fixtures'

const db: Record<string, unknown[]> = {
  giftCatalog: [
    gift({ id: 'g1', title: 'Oss', category: 'vocabulaire', teaser: 'Un mot, mille usages' }),
    gift({ id: 'g2', title: 'Hélio Gracie', category: 'champion' }),
    gift({ id: 'g3', title: 'Points de passage', category: 'arbitrage' }),
  ],
}
const markGiftViewed = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({ listRows: (k: string) => Promise.resolve([...(db[k] ?? [])]), markGiftViewed: (...a: unknown[]) => markGiftViewed(...a) }))
import Culture from '../Culture'

describe('Culture JJB — magazine', () => {
  it('affiche des cartes visuelles et filtre par thème', async () => {
    render(<MemoryRouter><Culture /></MemoryRouter>)
    expect(await screen.findByRole('button', { name: /oss/i })).toBeInTheDocument()
    await userEvent.click(screen.getAllByRole('button', { name: /arbitrage/i }).find((b) => b.hasAttribute('aria-pressed'))!)
    expect(screen.queryByRole('button', { name: /^oss/i })).toBeNull()
    expect(screen.getByRole('button', { name: /points de passage/i })).toBeInTheDocument()
  })
  it('ouvre un contenu en plein écran', async () => {
    render(<MemoryRouter><Culture /></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: /hélio gracie/i }))
    expect(screen.getByRole('dialog', { name: /hélio gracie/i })).toBeInTheDocument()
    expect(markGiftViewed).toHaveBeenCalledWith('g2')
  })
  it('propose une découverte au hasard', async () => {
    render(<MemoryRouter><Culture /></MemoryRouter>)
    await userEvent.click(await screen.findByRole('button', { name: /surprends-moi/i }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
