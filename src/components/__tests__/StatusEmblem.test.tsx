// Sprint 2 (DEC-UX2-07) : six emblèmes Fighting Club originaux, SVG locaux.
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import StatusEmblem from '../StatusEmblem'
import { FIGHTER_STATUSES } from '../../lib/fighterConfig'

describe('Emblèmes de statut', () => {
  it('un emblème distinct et nommé pour chacun des six statuts', () => {
    const motifs = FIGHTER_STATUSES.map((s) => {
      const { unmount } = render(<StatusEmblem status={s} />)
      const img = screen.getByRole('img', { name: `Emblème ${s.name}` })
      const motif = img.getAttribute('data-emblem')
      unmount()
      return motif
    })
    expect(motifs).toEqual(['epees', 'bouclier', 'flamme', 'crane', 'bouclier-renforce', 'couronne'])
  })
  it('SVG local, aucune image distante', () => {
    const { container } = render(<StatusEmblem status={FIGHTER_STATUSES[3]} />)
    expect(container.querySelector('svg')).not.toBeNull()
    expect(container.querySelector('image, img')).toBeNull()
  })
})
