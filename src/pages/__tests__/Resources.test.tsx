import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../../lib/session'
import { tech, resource } from '../../test/fixtures'

const db: Record<string, unknown[]> = {}
const deleteRow = vi.fn().mockResolvedValue(undefined)
const removeFile = vi.fn().mockResolvedValue(undefined)
vi.mock('../../lib/api', () => ({
  listRows: (k: string) => Promise.resolve(db[k] ?? []),
  deleteRow: (...a: unknown[]) => deleteRow(...a),
  removeFile: (...a: unknown[]) => removeFile(...a),
  signedFileUrl: vi.fn().mockResolvedValue('https://signed/f'),
}))
import Resources from '../Resources'

beforeEach(() => {
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  db.techniques = [tech({ id: 'k', name: 'Kimura' }), tech({ id: 'a', name: 'Americana' })]
  db.resources = [resource({ id: 'r1', title: 'Figure-quatre', kind: 'youtube', url: 'https://youtu.be/abcdEFGH123' }), resource({ id: 'r2', title: 'Schéma', kind: 'photo', url: null, storage_path: 'u1/x-schema.jpg' })]
  db.resourceLinks = [{ resource_id: 'r1', technique_id: 'k', owner_id: 'u1', created_at: '' }, { resource_id: 'r1', technique_id: 'a', owner_id: 'u1', created_at: '' }]
})

function renderPage() {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x', member: { user_id: 'u1', role: 'eleve', display_name: 'V' }, refresh: async () => {} }
  render(<SessionContext.Provider value={value}><MemoryRouter><Resources /></MemoryRouter></SessionContext.Provider>)
}

describe('Mes ressources', () => {
  it('liste toutes mes ressources et les capsules associées (sans duplication)', async () => {
    renderPage()
    const item = (await screen.findByText('Figure-quatre')).closest('li')!
    expect(item).toHaveTextContent('Kimura')
    expect(item).toHaveTextContent('Americana')
    expect(screen.getByText('Schéma').closest('li')).toHaveTextContent(/aucune technique/i)
  })
  it('supprime une ressource et son fichier', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /supprimer : schéma/i }))
    expect(deleteRow).toHaveBeenCalledWith('resources', 'r2')
    expect(removeFile).toHaveBeenCalledWith('u1/x-schema.jpg')
  })
  it('filtre par type', async () => {
    renderPage()
    await userEvent.click(await screen.findByRole('button', { name: /^vidéos/i }))
    expect(screen.queryByText('Schéma')).toBeNull()
    expect(screen.getByText('Figure-quatre')).toBeInTheDocument()
  })
})
