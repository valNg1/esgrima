import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NotesImport from '../NotesImport'

describe('NotesImport', () => {
  it("prévisualise les fiches, signale les incertitudes et importe après confirmation", async () => {
    const onImport = vi.fn().mockResolvedValue(undefined)
    render(<NotesImport onImport={onImport} />)
    await userEvent.type(screen.getByLabelText(/notes d.entraînement/i), 'Armbar garde fermée{enter}pivoter{enter}{enter}Berimbolo ?? pas sûr')
    await userEvent.click(screen.getByRole('button', { name: /analyser/i }))
    expect(screen.getByText('Armbar garde fermée')).toBeInTheDocument()
    expect(screen.getAllByText(/à valider/i).length).toBeGreaterThanOrEqual(1)
    await userEvent.click(screen.getByRole('button', { name: /importer 2 fiches/i }))
    expect(onImport).toHaveBeenCalledTimes(1)
    const drafts = onImport.mock.calls[0][0]
    expect(drafts).toHaveLength(2)
    expect(drafts[1].original_note).toBe('Berimbolo ?? pas sûr')
    expect(await screen.findByRole('status')).toHaveTextContent(/2 fiches importées/i)
  })
  it("n'importe rien si le texte est vide", async () => {
    const onImport = vi.fn()
    render(<NotesImport onImport={onImport} />)
    await userEvent.click(screen.getByRole('button', { name: /analyser/i }))
    expect(screen.getByText(/aucune note détectée/i)).toBeInTheDocument()
    expect(onImport).not.toHaveBeenCalled()
  })
  it("affiche l'erreur si l'import échoue", async () => {
    const onImport = vi.fn().mockRejectedValue(new Error('RLS'))
    render(<NotesImport onImport={onImport} />)
    await userEvent.type(screen.getByLabelText(/notes d.entraînement/i), 'Kimura demi-garde')
    await userEvent.click(screen.getByRole('button', { name: /analyser/i }))
    await userEvent.click(screen.getByRole('button', { name: /importer 1 fiche/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('RLS')
  })
})

describe('NotesImport — doublons', () => {
  it('signale les doublons et les transmet pour fusion sans recréer de fiche', async () => {
    const { tech } = await import('../../test/fixtures')
    const onImport = vi.fn().mockResolvedValue(undefined)
    render(<NotesImport existing={[tech({ id: 'k', name: 'Kimura' })]} onImport={onImport} />)
    await userEvent.type(screen.getByLabelText(/notes d.entraînement/i), 'Kimura{enter}depuis 100 kg{enter}{enter}Berimbolo')
    await userEvent.click(screen.getByRole('button', { name: /analyser/i }))
    expect(screen.getByText(/doublon de « Kimura »/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /importer 1 fiche · fusionner 1/i }))
    const [drafts, merges] = onImport.mock.calls[0]
    expect(drafts.map((d: { name: string }) => d.name)).toEqual(['Berimbolo'])
    expect(merges).toEqual([{ techniqueId: 'k', note: 'Kimura\ndepuis 100 kg' }])
  })
})
