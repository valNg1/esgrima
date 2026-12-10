// ESG-0061 — Spider chart du profil de combattant : un axe par famille, cliquable.
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SpiderChart from '../SpiderChart'
import { MAIN_FAMILIES } from '../../lib/families'

const axes = MAIN_FAMILIES.map((family, i) => ({ family, value: i === 7 ? 4.3 : i === 0 ? null : 2, evaluated: i === 0 ? 0 : 1, total: 1, techniques: [] }))

describe('SpiderChart', () => {
  it('huit axes cliquables avec la valeur de 1 à 5 ou « non évaluée »', () => {
    render(<SpiderChart axes={axes} onSelect={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(8)
    expect(screen.getByRole('button', { name: /soumissions · 4,3 sur 5/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /combat debout · non évaluée/i })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /profil de combattant/i })).toBeInTheDocument()
  })
  it('clic ou clavier sur un axe : famille sélectionnée', async () => {
    const onSelect = vi.fn()
    render(<SpiderChart axes={axes} selected="Gardes" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /soumissions/i }))
    expect(onSelect).toHaveBeenCalledWith('Soumissions')
    screen.getByRole('button', { name: /^dos|prises du dos/i }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenCalledWith('Prises du dos')
    expect(screen.getByRole('button', { name: /gardes/i })).toHaveAttribute('aria-pressed', 'true')
  })
})
