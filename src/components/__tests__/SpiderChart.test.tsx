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

describe('SpiderChart — correction UX PO du 12/12/2026', () => {
  it('une famille non évaluée n’est jamais tracée comme zéro : pas de point, polygone sur les seules familles évaluées', () => {
    const { container } = render(<SpiderChart axes={axes} onSelect={() => {}} />)
    expect(container.querySelectorAll('circle[data-axis]')).toHaveLength(7)
    expect(container.querySelector('circle[data-axis="Combat debout"]')).toBeNull()
    const shape = container.querySelector('[data-shape]')!.getAttribute('points')!.trim().split(/\s+/)
    expect(shape).toHaveLength(7)
  })
  it('moins de trois familles évaluées : points seuls, sans polygone trompeur', () => {
    const few = MAIN_FAMILIES.map((family, i) => ({ family, value: i < 2 ? 3 : null, evaluated: i < 2 ? 1 : 0, total: 1 }))
    const { container } = render(<SpiderChart axes={few} onSelect={() => {}} />)
    expect(container.querySelector('[data-shape]')).toBeNull()
    expect(container.querySelectorAll('circle[data-axis]')).toHaveLength(2)
  })
})

describe('SpiderChart — 9e axe Relâchement (retour PO du 22/12/2026)', () => {
  const extra = (value: number | null) => ({ label: 'Relâchement', short: 'Relâchement', value, target: 4, onSelect: vi.fn() })
  it('neuf axes avec l’axe supplémentaire, valeur et cible incluses', () => {
    const { container } = render(<SpiderChart axes={axes} extra={extra(3.5)} onSelect={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(9)
    expect(screen.getByRole('button', { name: /relâchement · 3,5 sur 5/i })).toBeInTheDocument()
    expect(container.querySelector('[data-target]')!.getAttribute('points')!.trim().split(' ')).toHaveLength(9)
    expect(container.querySelectorAll('circle[data-axis]')).toHaveLength(8)
    expect(container.querySelector('circle[data-axis="Relâchement"]')).not.toBeNull()
    expect(screen.getByRole('img', { name: /relâchement 4 sur 5/i })).toBeInTheDocument()
  })
  it('axe non noté : « non évaluée », pas de point, jamais zéro', () => {
    const { container } = render(<SpiderChart axes={axes} extra={extra(null)} onSelect={() => {}} />)
    expect(screen.getByRole('button', { name: /relâchement · non évaluée/i })).toBeInTheDocument()
    expect(container.querySelector('circle[data-axis="Relâchement"]')).toBeNull()
    expect(container.querySelector('[data-shape]')!.getAttribute('points')!.trim().split(/\s+/)).toHaveLength(7)
  })
  it('clic ou clavier sur le 9e axe : appelle son action, pas celle des familles', async () => {
    const onSelect = vi.fn(); const e = extra(3)
    render(<SpiderChart axes={axes} extra={e} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /relâchement/i }))
    expect(e.onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).not.toHaveBeenCalled()
  })
  it('sans axe supplémentaire : huit axes comme avant', () => {
    render(<SpiderChart axes={axes} onSelect={() => {}} />)
    expect(screen.getAllByRole('button')).toHaveLength(8)
  })
})
