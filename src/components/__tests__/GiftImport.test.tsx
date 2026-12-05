import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import GiftImport from '../GiftImport'

describe('GiftImport — alimentation du référentiel par le DT', () => {
  it('prévisualise, signale les erreurs ligne par ligne, importe les lignes valides', async () => {
    const onImport = vi.fn().mockResolvedValue(undefined)
    render(<GiftImport onImport={onImport} />)
    await userEvent.click(screen.getByLabelText(/contenus/i))
    await userEvent.paste(JSON.stringify([{ external_key: 'voc-oss', category: 'vocabulaire', title: 'Oss', body: 'x', status: 'valide' }, { external_key: 'x', category: 'poème', title: 't', body: 'b' }]))
    await userEvent.click(screen.getByRole('button', { name: /vérifier/i }))
    expect(screen.getByText(/1 contenu valide/i)).toBeInTheDocument()
    expect(screen.getAllByText(/ligne 2/i).length).toBeGreaterThan(0)
    await userEvent.click(screen.getByRole('button', { name: /importer 1 contenu/i }))
    expect(onImport).toHaveBeenCalledWith([expect.objectContaining({ external_key: 'voc-oss' })], false)
    expect(await screen.findByRole('status')).toHaveTextContent(/1 contenu importé/i)
  })
})
