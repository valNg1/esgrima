import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TechniquePicker from '../TechniquePicker'
import { tech } from '../../test/fixtures'

describe('TechniquePicker', () => {
  const list = [tech({ id: 'a', name: 'Armbar' }), tech({ id: 'k', name: 'Kimura' })]
  it('coche et décoche des techniques', async () => {
    const onChange = vi.fn()
    render(<TechniquePicker techniques={list} value={['a']} onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Kimura'))
    expect(onChange).toHaveBeenLastCalledWith(['a', 'k'])
    await userEvent.click(screen.getByLabelText('Armbar'))
    expect(onChange).toHaveBeenLastCalledWith([])
  })
  it('filtre par recherche', async () => {
    render(<TechniquePicker techniques={list} value={[]} onChange={() => {}} />)
    await userEvent.type(screen.getByPlaceholderText(/filtrer/i), 'kim')
    expect(screen.queryByLabelText('Armbar')).toBeNull()
    expect(screen.getByLabelText('Kimura')).toBeInTheDocument()
  })
  it('indique une bibliothèque vide', () => {
    render(<TechniquePicker techniques={[]} value={[]} onChange={() => {}} />)
    expect(screen.getByText(/aucune technique/i)).toBeInTheDocument()
  })
})
