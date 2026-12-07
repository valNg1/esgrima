import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WeeklyActivityChart from '../WeeklyActivityChart'

const rows = [
  { weekStart: '2026-11-30', label: 'S49', period: '30 nov. – 6 déc.', hours: 4.5, capsules: 39, ratio: 1 },
  { weekStart: '2026-11-23', label: 'S48', period: '23 nov. – 29 nov.', hours: null, capsules: 0, ratio: 0 },
]

describe('WeeklyActivityChart', () => {
  it('une ligne par semaine : période, barre horizontale, heures, techniques ajoutées', () => {
    render(<WeeklyActivityChart rows={rows} onSaveHours={vi.fn()} />)
    const row = screen.getByRole('listitem', { name: /S49/ })
    expect(row).toHaveTextContent('30 nov. – 6 déc.')
    expect(row).toHaveTextContent('4,5 h')
    expect(row).toHaveTextContent('39 techniques ajoutées')
    expect(within(row).getByRole('meter')).toHaveAttribute('aria-valuenow', '4.5')
    expect(screen.getByRole('listitem', { name: /S48/ })).toHaveTextContent(/à renseigner/i)
  })
  it('modifier les heures d’une semaine passée', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<WeeklyActivityChart rows={rows} onSaveHours={onSave} />)
    await userEvent.click(within(screen.getByRole('listitem', { name: /S48/ })).getByRole('button', { name: /heures/i }))
    const input = screen.getByLabelText(/heures d.entraînement S48/i)
    await userEvent.clear(input)
    await userEvent.type(input, '3,5')
    await userEvent.click(screen.getByRole('button', { name: /ok/i }))
    expect(onSave).toHaveBeenCalledWith('2026-11-23', 3.5)
  })
  it('refuse une valeur hors bornes', async () => {
    const onSave = vi.fn()
    render(<WeeklyActivityChart rows={rows} onSaveHours={onSave} />)
    await userEvent.click(within(screen.getByRole('listitem', { name: /S49/ })).getByRole('button', { name: /heures/i }))
    const input = screen.getByLabelText(/heures d.entraînement S49/i)
    await userEvent.clear(input)
    await userEvent.type(input, '80')
    await userEvent.click(screen.getByRole('button', { name: /ok/i }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/0 et 60/)
  })
})
