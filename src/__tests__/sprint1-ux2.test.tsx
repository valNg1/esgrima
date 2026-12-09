// ESG — Sprint 1 UX 2.0 : tests d'acceptation (écrits avant l'implémentation).
// Navigation à 5 entrées, accès aux pages cachées, sémantique française, action principale.
import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SessionContext, type SessionState } from '../lib/session'
import { SECTIONS, sectionFor } from '../lib/roles'
import { FIGHTER_STATUSES, CONQUISTAS } from '../lib/fighterConfig'
import { INTENSITY_LEVELS, TECHNIQUE_LEVELS } from '../lib/personas'
import Layout from '../components/Layout'
import Inspiration from '../pages/Inspiration'

vi.mock('../lib/supabase', () => ({ supabase: { auth: { signOut: vi.fn() } } }))

const ENTRIES = ['Accueil', 'Techniques', 'Progression', 'Entraînement', 'Inspiration']
/** Portugais non technique interdit dans la navigation et les libellés de premier niveau (AC-06). */
const PORTUGUESE = /Minha|Jornada|Garra|Conquista|Bora|Treinar|Presentes|Meu Jogo|Obrigado|Cada treino|Casca|Cem Horas|Especialista|A Volta|Centurião/i

function renderLayout(path = '/', role: 'eleve' | 'dirigeant' = 'eleve') {
  const value: SessionState = { loading: false, userId: 'u1', email: 'x@y.z', member: { user_id: 'u1', role, display_name: 'Val' }, refresh: async () => {} }
  return render(<SessionContext.Provider value={value}><MemoryRouter initialEntries={[path]}><Layout /></MemoryRouter></SessionContext.Provider>)
}
const labels = (nav: HTMLElement) => within(nav).getAllByRole('link').map((a) => a.textContent?.trim())
const hrefs = (nav: HTMLElement) => within(nav).getAllByRole('link').map((a) => a.getAttribute('href'))

describe('AC-01 / AC-02 — cinq entrées principales, identiques sur PC et mobile', () => {
  it('ordre : Accueil, Techniques, Progression, Entraînement, Inspiration', () => {
    expect(SECTIONS.map((s) => s.label)).toEqual(ENTRIES)
  })
  it('barre mobile et barre PC : mêmes libellés, mêmes destinations', () => {
    renderLayout()
    const mobile = screen.getByRole('navigation', { name: /navigation mobile/i })
    const desktop = screen.getByRole('navigation', { name: /navigation principale/i })
    expect(labels(mobile)).toEqual(ENTRIES)
    expect(labels(desktop)).toEqual(ENTRIES)
    expect(hrefs(mobile)).toEqual(hrefs(desktop))
  })
  it('entrée active identifiable (aria-current) sur les deux barres', () => {
    renderLayout('/journal')
    for (const name of [/navigation mobile/i, /navigation principale/i]) {
      const nav = screen.getByRole('navigation', { name })
      expect(within(nav).getByRole('link', { name: 'Entraînement' })).toHaveAttribute('aria-current', 'page')
    }
  })
  it('pas de sixième entrée : le profil reste dans le menu de l’avatar', () => {
    renderLayout('/', 'dirigeant')
    expect(within(screen.getByRole('navigation', { name: /navigation mobile/i })).getAllByRole('link')).toHaveLength(5)
  })
})

describe('AC-03 / AC-04 — pages auparavant cachées', () => {
  it('Mon arsenal technique (/bagage) accessible depuis Techniques', () => {
    renderLayout('/bibliotheque')
    const sub = screen.getByRole('navigation', { name: 'Techniques' })
    expect(within(sub).getByRole('link', { name: 'Mon arsenal technique' })).toHaveAttribute('href', '/bagage')
    expect(sectionFor('/bagage')?.label).toBe('Techniques')
  })
  it('Mon activité sportive (/intensite) accessible depuis Entraînement', () => {
    renderLayout('/journal')
    const sub = screen.getByRole('navigation', { name: 'Entraînement' })
    expect(within(sub).getByRole('link', { name: 'Mon activité sportive' })).toHaveAttribute('href', '/intensite')
    expect(sectionFor('/intensite')?.label).toBe('Entraînement')
  })
})

describe('Réorganisation des pages existantes (aucune perte, AC-10)', () => {
  it.each([
    ['/bagage', 'Techniques'], ['/bibliotheque', 'Techniques'], ['/capsule/abc', 'Techniques'], ['/enchainements', 'Techniques'], ['/ressources', 'Techniques'],
    ['/progression', 'Progression'], ['/conquistas', 'Progression'], ['/chief-of-staff', 'Progression'], ['/referentiel', 'Progression'], ['/correspondances', 'Progression'],
    ['/journal', 'Entraînement'], ['/intensite', 'Entraînement'], ['/planning', 'Entraînement'], ['/saison', 'Entraînement'],
    ['/inspiration', 'Inspiration'], ['/culture', 'Inspiration'], ['/presentes', 'Inspiration'],
  ])('%s → %s', (path, label) => {
    expect(sectionFor(path)?.label).toBe(label)
  })
  it('toutes les routes historiques restent atteignables par un sous-onglet', () => {
    const all = SECTIONS.flatMap((s) => s.links.map((l) => l.to))
    for (const p of ['/', '/bibliotheque', '/bagage', '/enchainements', '/ressources', '/progression', '/conquistas', '/chief-of-staff', '/referentiel', '/correspondances', '/journal', '/intensite', '/planning', '/saison', '/inspiration', '/culture', '/presentes']) expect(all).toContain(p)
  })
  it('Progression : Mes accomplissements et Mes objectifs', () => {
    const prog = SECTIONS.find((s) => s.label === 'Progression')!
    expect(prog.links).toEqual(expect.arrayContaining([{ to: '/conquistas', label: 'Mes accomplissements' }, { to: '/chief-of-staff', label: 'Mes objectifs' }]))
  })
})

describe('AC-06 — aucun libellé portugais non technique dans la navigation', () => {
  it('entrées et sous-onglets', () => {
    for (const s of SECTIONS) {
      expect(s.label).not.toMatch(PORTUGUESE)
      for (const l of s.links) expect(l.label).not.toMatch(PORTUGUESE)
    }
    expect(SECTIONS.flatMap((s) => s.links.map((l) => l.label))).not.toContain('Capsules')
  })
  it('noms des accomplissements en français', () => {
    for (const c of CONQUISTAS) expect(c.name).not.toMatch(PORTUGUESE)
  })
})

describe('AC-08 — pas de défilement horizontal involontaire sur mobile', () => {
  it('barre mobile en 5 colonnes, sous-onglets qui passent à la ligne', () => {
    renderLayout('/bibliotheque')
    const mobile = screen.getByRole('navigation', { name: /navigation mobile/i })
    expect(mobile.className).toMatch(/grid-cols-5/)
    expect(mobile.className).toMatch(/safe-area-inset-bottom/)
    const sub = screen.getByRole('navigation', { name: 'Techniques' })
    expect(sub.className).toMatch(/flex-wrap/)
    expect(sub.className).not.toMatch(/overflow-x-auto/)
  })
})

describe('Dimensions distinctes : statut, activité, couverture technique', () => {
  it('les noms des statuts Rookie → Mastermind ne servent qu’au statut Esgrima', () => {
    const statuses = new Set(FIGHTER_STATUSES.map((s) => s.name))
    for (const l of [...INTENSITY_LEVELS, ...TECHNIQUE_LEVELS]) expect(statuses.has(l.name)).toBe(false)
  })
  it('les seuils de calcul sont inchangés', () => {
    expect(INTENSITY_LEVELS.map((l) => l.min)).toEqual([0, 2, 4, 6, 8])
    expect(TECHNIQUE_LEVELS.map((l) => l.min)).toEqual([0, 10, 25, 50, 100])
  })
})

describe('Inspiration — état vide sobre, sans contenu fictif', () => {
  it('affiche le formulaire sans inventer de combattants ni de vidéos', async () => {
    render(<MemoryRouter><Inspiration /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'Les combattants qui m’inspirent' })).toBeInTheDocument()
    expect(await screen.findByRole('button', { name: 'Suivre' })).toBeInTheDocument()
    expect(screen.queryAllByRole('img')).toHaveLength(0)
  })
})
