// ESG-0068 — Technical Fighter Matrix : 8 familles × 5 grades, score /5, couverture distincte, couleurs, cellules cliquables.
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TechnicalMatrix from '../TechnicalMatrix'
import { buildMatrix } from '../../lib/matrix'
import type { ReferenceTechnique } from '../../types'

const ref = (id: string, family: string, belt: string): ReferenceTechnique => ({ id, name: id, aliases: [], category: null, technique_type: null, position_start: null, description: null, source_label: null, source_url: null, belt_level: belt, created_at: '', kind: 'technique', family })
const matrix = buildMatrix({
  references: [ref('k', 'Soumissions', 'blanche'), ref('t', 'Soumissions', 'blanche'), ref('d', 'Gardes', 'bleue'), ref('s', 'Combat debout', 'blanche')],
  techniques: [{ id: 'mk', name: 'Kimura' }, { id: 'mt', name: 'Triangle' }, { id: 'ms', name: 'Sprawl' }],
  crossRefs: [{ id: '1', owner_id: 'u', technique_id: 'mk', reference_id: 'k', relation: 'identique', note: null, created_at: '' },
    { id: '2', owner_id: 'u', technique_id: 'mt', reference_id: 't', relation: 'identique', note: null, created_at: '' },
    { id: '3', owner_id: 'u', technique_id: 'ms', reference_id: 's', relation: 'identique', note: null, created_at: '' }],
  assessments: [
    { user_id: 'u', technique_id: 'mk', efficacy: 5, ease: 4, preference: 5, difficulty: null, updated_at: '' },
    { user_id: 'u', technique_id: 'mt', efficacy: 3, ease: 3, preference: 3, difficulty: null, updated_at: '' },
    { user_id: 'u', technique_id: 'ms', efficacy: 2, ease: 3, preference: 3, difficulty: null, updated_at: '' },
  ],
})

describe('TechnicalMatrix', () => {
  it('affiche 40 cellules : 8 familles en lignes, 5 grades en colonnes', () => {
    render(<TechnicalMatrix matrix={matrix} onSelect={() => {}} />)
    expect(screen.getByRole('table', { name: /technical fighter matrix/i })).toBeInTheDocument()
    expect(screen.getAllByRole('rowheader')).toHaveLength(8)
    for (const g of ['Blanche', 'Bleue', 'Violette', 'Marron', 'Noire']) expect(screen.getByRole('columnheader', { name: g })).toBeInTheDocument()
    expect(screen.getAllByRole('gridcell')).toHaveLength(40)
  })
  it('chaque cellule annonce séparément score et couverture, et sa couleur suit le seuil', () => {
    render(<TechnicalMatrix matrix={matrix} onSelect={() => {}} />)
    const sub = screen.getByRole('button', { name: 'Soumissions · Blanche : score 3,8 sur 5, intermédiaire, couverture 2 sur 2' })
    expect(sub).toHaveAttribute('data-state', 'intermediaire')
    expect(screen.getByRole('button', { name: /combat debout · blanche : score 2,7 sur 5, axe d'amélioration/i })).toHaveAttribute('data-state', 'ameliorer')
    expect(screen.getByRole('button', { name: 'Gardes · Bleue : non évalué, couverture 0 sur 1' })).toHaveAttribute('data-state', 'non_evalue')
    expect(screen.getByRole('gridcell', { name: 'Gardes · Noire : non applicable' })).toBeInTheDocument()
  })
  it('une cellule se sélectionne à la souris ou au clavier', async () => {
    const onSelect = vi.fn()
    render(<TechnicalMatrix matrix={matrix} onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /soumissions · blanche/i }))
    expect(onSelect).toHaveBeenCalledWith('Soumissions', 'blanche')
    screen.getByRole('button', { name: /gardes · bleue/i }).focus()
    await userEvent.keyboard('{Enter}')
    expect(onSelect).toHaveBeenLastCalledWith('Gardes', 'bleue')
  })
  it('légende explicite des couleurs, distinction non évalué / non applicable', () => {
    render(<TechnicalMatrix matrix={matrix} onSelect={() => {}} />)
    for (const t of ['Point fort (≥ 4)', 'Intermédiaire', 'Axe d\'amélioration (≤ 3)', 'Non évalué', 'Non applicable']) expect(screen.getByText(t)).toBeInTheDocument()
  })
})
