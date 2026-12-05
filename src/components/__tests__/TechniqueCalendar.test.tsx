import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TechniqueCalendar from '../TechniqueCalendar'
import { tech } from '../../test/fixtures'

const list = [
  tech({ id: 'a', name: 'Americana', code: 'ESG-T-0036', learned_on: '2026-12-03', category: 'Soumissions' }),
  tech({ id: 'k', name: 'Kimura', code: 'ESG-T-0037', learned_on: '2026-12-03', category: 'Soumissions' }),
]

describe('TechniqueCalendar', () => {
  it('affiche une case numérotée par technique, regroupée par mois', () => {
    render(<TechniqueCalendar techniques={list} today="2026-12-04" onOpen={() => {}} />)
    expect(screen.getByRole('heading', { name: /décembre 2026/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /case 1.*americana/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /case 2.*kimura/i })).toBeInTheDocument()
  })

  it('ouvre la capsule au clic', async () => {
    const onOpen = vi.fn()
    render(<TechniqueCalendar techniques={list} today="2026-12-04" onOpen={onOpen} />)
    await userEvent.click(screen.getByRole('button', { name: /case 2.*kimura/i }))
    expect(onOpen).toHaveBeenCalledWith('k')
  })

  it('signale sur la case les expériences déjà consignées', () => {
    render(<TechniqueCalendar techniques={list} today="2026-12-04" onOpen={() => {}} experienceCounts={{ k: 3 }} />)
    expect(screen.getByRole('button', { name: /case 2.*kimura.*3 expériences/i })).toBeInTheDocument()
  })

  it('regroupe les mois consécutifs sans technique sur une seule ligne', () => {
    render(<TechniqueCalendar techniques={list} today="2026-12-04" onOpen={() => {}} />)
    expect(screen.getByText(/septembre 2026 – novembre 2026 : aucune nouvelle technique/i)).toBeInTheDocument()
  })
})
