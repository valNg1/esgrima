import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ExperienceQuickForm from '../ExperienceQuickForm'

describe('ExperienceQuickForm', () => {
  it('enregistre en trois gestes : contexte, ressenti, enregistrer', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<ExperienceQuickForm today="2026-12-05" onSave={onSave} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Randori' }))
    await userEvent.click(screen.getByRole('radio', { name: /difficulté/i }))
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(onSave).toHaveBeenCalledWith({ context: 'randori', feeling: 'difficulte', experienced_on: '2026-12-05', comment: '' })
    expect(await screen.findByRole('status')).toHaveTextContent(/enregistrée/i)
    expect(screen.getByRole('radio', { name: 'Randori' })).not.toBeChecked()
  })

  it('commentaire libre compatible dictée et date modifiable', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<ExperienceQuickForm today="2026-12-05" onSave={onSave} />)
    const comment = screen.getByLabelText(/commentaire/i)
    expect(comment.tagName).toBe('TEXTAREA')
    expect(comment).toHaveAttribute('lang', 'fr')
    expect(comment).toHaveAttribute('autocapitalize', 'sentences')
    await userEvent.click(screen.getByRole('radio', { name: 'Cours' }))
    await userEvent.click(screen.getByRole('radio', { name: /réussi/i }))
    await userEvent.type(comment, 'Bien senti le cross face')
    const date = screen.getByLabelText(/date/i)
    await userEvent.clear(date)
    await userEvent.type(date, '2026-12-03')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(onSave).toHaveBeenCalledWith({ context: 'cours', feeling: 'reussi', experienced_on: '2026-12-03', comment: 'Bien senti le cross face' })
  })

  it('explique ce qui manque sans rien envoyer', async () => {
    const onSave = vi.fn()
    render(<ExperienceQuickForm today="2026-12-05" onSave={onSave} />)
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/contexte/i)
  })

  it("garde la saisie si l'enregistrement échoue", async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Réseau indisponible'))
    render(<ExperienceQuickForm today="2026-12-05" onSave={onSave} />)
    await userEvent.click(screen.getByRole('radio', { name: 'Drill' }))
    await userEvent.click(screen.getByRole('radio', { name: /en partie/i }))
    await userEvent.type(screen.getByLabelText(/commentaire/i), 'à revoir')
    await userEvent.click(screen.getByRole('button', { name: /enregistrer/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Réseau indisponible')
    expect(screen.getByLabelText(/commentaire/i)).toHaveValue('à revoir')
  })
})
