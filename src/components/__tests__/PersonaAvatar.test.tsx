import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import PersonaAvatar from '../PersonaAvatar'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS } from '../../lib/personas'

describe('PersonaAvatar', () => {
  it('10 avatars distincts (emblème propre à chaque persona)', () => {
    const glyphs = new Set<string>()
    for (const l of [...INTENSITY_LEVELS, ...TECHNIQUE_LEVELS]) {
      const { container, unmount } = render(<PersonaAvatar level={l} />)
      expect(screen.getByRole('img', { name: `Avatar ${l.name}` })).toBeInTheDocument()
      glyphs.add(container.querySelector('[data-glyph]')!.innerHTML)
      unmount()
    }
    expect(glyphs.size).toBe(10)
  })
  it('sans niveau : avatar neutre « non renseigné »', () => {
    render(<PersonaAvatar level={null} />)
    expect(screen.getByRole('img', { name: /non renseigné/i })).toBeInTheDocument()
  })
})
