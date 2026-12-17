import { describe, it, expect } from 'vitest'
import { render } from '@testing-library/react'
import AvatarM1 from '../AvatarM1'
import { M1_LOOKS } from '../../lib/avatarM1'
import { RANKS } from '../../lib/rank'

describe('AvatarM1 — pilote ESG-0096', () => {
  it('définit un rendu pour chacun des six statuts Fighter réels', () => {
    expect(M1_LOOKS.map((l) => l.statusId)).toEqual(RANKS.map((r) => r.id))
  })
  it('un statut inconnu ne casse pas le rendu (repli sur le premier statut)', () => {
    const { container } = render(<AvatarM1 statusId="inconnu" />)
    expect(container.querySelector('svg')).not.toBeNull()
  })
  it('expression et orientation évoluent avec le statut, le visage de base reste celui de M1', () => {
    expect(new Set(M1_LOOKS.map((l) => l.expression)).size).toBeGreaterThanOrEqual(3)
    expect(new Set(M1_LOOKS.map((l) => l.orientation)).size).toBeGreaterThanOrEqual(3)
    expect(M1_LOOKS.every((l) => l.morphotype === 'M1')).toBe(true)
  })
  it('aucun protège-dents, aucun XP, aucun texte embarqué ni script', () => {
    for (const look of M1_LOOKS) {
      const { container, unmount } = render(<AvatarM1 statusId={look.statusId} />)
      const html = container.innerHTML
      expect(html).not.toMatch(/<text|<script|<image|xlink:href|data-mouthguard/i)
      expect(html).not.toMatch(/\bXP\b/)
      unmount()
    }
  })
  it('accessible : titre porteur du statut, ou masqué si décoratif', () => {
    const named = render(<AvatarM1 statusId="prelim" label="Avatar Prelim" />)
    expect(named.getByRole('img', { name: 'Avatar Prelim' })).toBeInTheDocument()
    named.unmount()
    const deco = render(<AvatarM1 statusId="prelim" />)
    expect(deco.container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })
  it('chaque statut produit un dessin distinct', () => {
    const seen = new Set<string>()
    for (const look of M1_LOOKS) {
      const { container, unmount } = render(<AvatarM1 statusId={look.statusId} />)
      seen.add(container.innerHTML.replace(/id="[^"]*"|url\(#[^)]*\)/g, ''))
      unmount()
    }
    expect(seen.size).toBe(6)
  })
  it('les identifiants internes sont uniques entre deux avatars affichés ensemble', () => {
    const { container } = render(<><AvatarM1 statusId="contender" /><AvatarM1 statusId="champion" /></>)
    const ids = [...container.querySelectorAll('[id]')].map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
