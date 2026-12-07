// Revue PO 07/12/2026 : « Mon rythme d'entraînement » remplace « Mon engagement ».
import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import TrainingRhythmCard from '../TrainingRhythmCard'
import type { TrainingRhythm } from '../../lib/rhythm'

const base: TrainingRhythm = {
  current: { weekStart: '2026-12-14', daysElapsed: 3, minutes: 150, sessions: 2, acquired: 1, consolidations: 0 },
  reference: { weeks: 4, from: '2026-11-16', to: '2026-12-13', minutes: 120, sessions: 1.25, acquired: 0.5, consolidations: 0 },
}

describe('Mon rythme d’entraînement', () => {
  it('quatre indicateurs de la semaine, chacun avec sa moyenne de référence', () => {
    render(<TrainingRhythmCard rhythm={base} />)
    const box = screen.getByRole('region', { name: 'Mon rythme d’entraînement' })
    const items = within(box).getAllByRole('listitem')
    expect(items.map((i) => i.textContent)).toEqual([
      expect.stringMatching(/Volume.*2 h 30.*Moyenne 2 h \/ sem\./),
      expect.stringMatching(/Séances.*2.*Moyenne 1,3 \/ sem\./),
      expect.stringMatching(/Techniques acquises.*1.*Moyenne 0,5 \/ sem\./),
      expect.stringMatching(/Consolidations réussies.*0.*Moyenne 0 \/ sem\./),
    ])
  })
  it('période de référence explicite et semaine en cours présentée comme partielle', () => {
    render(<TrainingRhythmCard rhythm={base} />)
    expect(screen.getByText(/moyenne des 4 semaines complètes précédentes \(16 nov\. – 13 déc\.\)/i)).toBeInTheDocument()
    expect(screen.getByText(/semaine en cours · jour 3 sur 7/i)).toBeInTheDocument()
  })
  it('moins de quatre semaines : période précisée au singulier', () => {
    render(<TrainingRhythmCard rhythm={{ ...base, reference: { ...base.reference!, weeks: 1, from: '2026-12-07' } }} />)
    expect(screen.getByText(/moyenne de la seule semaine complète disponible \(7 déc\. – 13 déc\.\)/i)).toBeInTheDocument()
  })
  it('sans historique : « Pas encore de référence »', () => {
    render(<TrainingRhythmCard rhythm={{ ...base, reference: null }} />)
    expect(screen.getByText('Pas encore de référence')).toBeInTheDocument()
    expect(screen.queryByText(/Moyenne/)).toBeNull()
  })
  it('aucun objectif, aucune jauge, aucun réglage, aucun message de remise à zéro, pas de flèche de baisse', () => {
    render(<TrainingRhythmCard rhythm={base} />)
    expect(screen.queryByRole('meter')).toBeNull()
    expect(screen.queryByRole('button', { name: /ajuster/i })).toBeNull()
    expect(screen.queryByText(/objectif|remise à zéro|repart|en baisse|▼|↓/i)).toBeNull()
  })
})
