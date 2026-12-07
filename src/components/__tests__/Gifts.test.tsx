import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { gift } from '../../test/fixtures'

const grantGift = vi.fn()
const openGift = vi.fn().mockResolvedValue(undefined)
const fetchGift = vi.fn()
vi.mock('../../lib/api', () => ({ grantGift: (...a: unknown[]) => grantGift(...a), openGift: (...a: unknown[]) => openGift(...a), fetchGift: (...a: unknown[]) => fetchGift(...a) }))

import GiftProvider, { useGifts } from '../GiftProvider'
import GiftReveal from '../GiftReveal'

function Trigger({ k }: { k: string }) {
  const { offer } = useGifts()
  return <button onClick={() => void offer(k)}>contribuer</button>
}

beforeEach(() => { grantGift.mockReset(); openGift.mockClear(); fetchGift.mockReset() })

describe('Presentes — proposition après contribution', () => {
  it('propose un cadeau, ouverture immédiate avec animation puis contenu', async () => {
    grantGift.mockResolvedValue({ event_id: 'ev1', gift_id: 'g1', created: true })
    fetchGift.mockResolvedValue(gift({ id: 'g1', title: 'Oss', category: 'vocabulaire', body: 'Salut des tatamis.' }))
    render(<GiftProvider><Trigger k="experience:abc" /></GiftProvider>)
    await userEvent.click(screen.getByText('contribuer'))
    expect(grantGift).toHaveBeenCalledWith('experience:abc')
    const bubble = await screen.findByRole('status', { name: /cadeau reçu/i })
    expect(bubble).toHaveTextContent(/un cadeau pour toi/i)
    await userEvent.click(screen.getByRole('button', { name: /ouvrir/i }))
    expect(await screen.findByRole('dialog', { name: /oss/i })).toHaveTextContent('Salut des tatamis.')
    expect(openGift).toHaveBeenCalledWith('ev1')
  })

  it('« Plus tard » referme sans ouvrir (le cadeau reste à découvrir)', async () => {
    grantGift.mockResolvedValue({ event_id: 'ev1', gift_id: 'g1', created: true })
    render(<GiftProvider><Trigger k="experience:abc" /></GiftProvider>)
    await userEvent.click(screen.getByText('contribuer'))
    await userEvent.click(await screen.findByRole('button', { name: /plus tard/i }))
    expect(screen.queryByRole('status', { name: /presente/i })).toBeNull()
    expect(openGift).not.toHaveBeenCalled()
  })

  it('requête répétée ou référentiel vide : aucune bulle', async () => {
    grantGift.mockResolvedValueOnce({ event_id: 'ev1', gift_id: 'g1', created: false }).mockResolvedValueOnce({ event_id: 'ev2', gift_id: null, created: true })
    render(<GiftProvider><Trigger k="experience:abc" /></GiftProvider>)
    await userEvent.click(screen.getByText('contribuer'))
    await userEvent.click(screen.getByText('contribuer'))
    await act(async () => {})
    expect(screen.queryByRole('status', { name: /presente/i })).toBeNull()
  })

  it('une erreur du moteur n’interrompt jamais le parcours', async () => {
    grantGift.mockRejectedValue(new Error('down'))
    render(<GiftProvider><Trigger k="experience:abc" /></GiftProvider>)
    await userEvent.click(screen.getByText('contribuer'))
    await act(async () => {})
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('GiftReveal', () => {
  it('affiche catégorie, titre, texte, source et lien média', async () => {
    render(<GiftReveal gift={gift({ id: 'g', title: 'Hélio Gracie', category: 'champion', body: 'Portrait.', source_label: 'Livre X', source_url: 'https://ex.org', media_url: 'https://youtu.be/abcdEFGH123' })} onClose={() => {}} animate={false} />)
    const d = screen.getByRole('dialog', { name: /hélio gracie/i })
    expect(d).toHaveTextContent('Portrait de champion')
    expect(d).toHaveTextContent('Portrait.')
    expect(screen.getByRole('link', { name: /livre x/i })).toHaveAttribute('href', 'https://ex.org')
    expect(screen.getByTitle(/hélio gracie/i)).toHaveAttribute('src', expect.stringContaining('youtube-nocookie'))
  })
  it('signale clairement un contenu de test', () => {
    render(<GiftReveal gift={gift({ id: 'g', title: '[TEST] Oss', is_test: true })} onClose={() => {}} animate={false} />)
    expect(screen.getByText(/contenu de test/i)).toBeInTheDocument()
  })
})
