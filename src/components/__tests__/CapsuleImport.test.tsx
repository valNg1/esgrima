// ESG-0038 — Import Excel des capsules : prévisualisation, confirmation, deux modes. Écrit avant le composant.
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import CapsuleImport from '../CapsuleImport'
import { tech } from '../../test/fixtures'

vi.mock('../../lib/dates', async (orig) => ({ ...(await orig<typeof import('../../lib/dates')>()), todayIso: () => '2026-12-07' }))

const xlsx = (name: string) => new File([readFileSync(join(__dirname, '../../test/xlsx', name))], name, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', C = '33333333-3333-4333-8333-333333333333', D = '55555555-5555-4555-8555-555555555555'
const existing = [
  tech({ id: A, name: 'Kimura', learned_on: '2026-12-03' }), tech({ id: B, name: 'Triangle' }),
  tech({ id: C, name: 'Omoplata', learned_on: '2026-11-13' }), tech({ id: D, name: 'Armlock' }),
]

describe('CapsuleImport', () => {
  it('mode mise à jour : prévisualise puis écrit seulement après confirmation', async () => {
    const onApply = vi.fn().mockResolvedValue({ updated: 2, created: 0 })
    render(<CapsuleImport existing={existing} onApply={onApply} />)
    await userEvent.upload(screen.getByLabelText(/fichier excel/i), xlsx('capsules-cases.xlsx'))
    const preview = await screen.findByRole('region', { name: /prévisualisation/i })
    expect(within(preview).getByText(/2 capsules à mettre à jour/i)).toBeInTheDocument()
    expect(within(preview).getByText(/1 doublon/i)).toBeInTheDocument()
    expect(within(preview).getByText(/1 date invalide/i)).toBeInTheDocument()
    expect(within(preview).getByText(/1 erreur/i)).toBeInTheDocument()
    expect(within(preview).getAllByText(/ligne 7/i).length).toBeGreaterThan(0)
    expect(onApply).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: /confirmer : 2 mises à jour/i }))
    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply.mock.calls[0][0].updates.map((u: { id: string; to: string }) => [u.id, u.to])).toEqual([[A, '2026-11-20'], [B, '2026-11-15']])
    expect(onApply.mock.calls[0][0].creations).toHaveLength(0)
    expect(await screen.findByRole('status')).toHaveTextContent(/2 capsules mises à jour/i)
  })

  it('mode création : nouvelles capsules et doublons détectés', async () => {
    const onApply = vi.fn().mockResolvedValue({ updated: 0, created: 2 })
    render(<CapsuleImport existing={existing} onApply={onApply} />)
    await userEvent.click(screen.getByRole('radio', { name: /création de nouvelles capsules/i }))
    await userEvent.upload(screen.getByLabelText(/fichier excel/i), xlsx('capsules-cases.xlsx'))
    const preview = await screen.findByRole('region', { name: /prévisualisation/i })
    expect(within(preview).getByText(/2 nouvelles capsules/i)).toBeInTheDocument()
    expect(within(preview).getByText(/2 doublons/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /confirmer : 2 créations/i }))
    expect(onApply.mock.calls[0][0].creations.map((c: { draft: { name: string } }) => c.draft.name)).toEqual(['Guillotine', 'De La Riva'])
    expect(await screen.findByRole('status')).toHaveTextContent(/2 capsules créées/i)
  })

  it('fichier sans changement : rien à confirmer', async () => {
    render(<CapsuleImport existing={[tech({ id: 'a45a15df-dcb8-4bc8-8228-1d157dd234e5', name: 'x' })]} onApply={vi.fn()} />)
    await userEvent.upload(screen.getByLabelText(/fichier excel/i), xlsx('capsules-export.xlsx'))
    const preview = await screen.findByRole('region', { name: /prévisualisation/i })
    expect(within(preview).getByText(/aucune modification à enregistrer/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /confirmer/i })).toBeNull()
  })
})
