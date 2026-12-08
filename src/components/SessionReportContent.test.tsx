import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SessionReportContent from './SessionReportContent'

const report = { session_id: 'session', body: 'Dictée', original_body: 'Dictée', events: [], revision: 1 }

describe('compte rendu avec synthèse', () => {
  it('affiche la synthèse avant la dictée et conserve le verbatim', () => {
    render(<SessionReportContent report={{ ...report, dashboard: {
      title: '100 kilos', overview: 'Bonne séance', mastery: 2, techniques: ['Kimura'],
      highlights: ['Contrôle'], priorities: ['Créer de l’espace'], takeaway: 'Gérer la pression',
    } }} />)
    expect(screen.getByRole('heading', { name: '100 kilos' })).toBeVisible()
    expect(screen.getByText('2/5')).toBeVisible()
    expect(screen.getByText('Dictée').closest('details')).not.toHaveAttribute('open')
  })

  it('conserve le rendu d’un compte rendu sans synthèse', () => {
    render(<SessionReportContent report={report} />)
    expect(screen.getByText('Dictée')).toBeVisible()
  })
})
