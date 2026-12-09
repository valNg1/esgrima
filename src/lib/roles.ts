import type { Role } from '../types'

export interface NavItem {
  to: string
  label: string
}

export interface Section {
  label: string
  icon: string
  to: string
  match: string[]
  links: NavItem[]
}

// Sprint 1 UX 2.0 (ESG-0033) : cinq entrées principales, identiques sur mobile et PC.
// Les routes historiques sont conservées ; chaque page est rangée sous une entrée.
export const SECTIONS: Section[] = [
  { label: 'Accueil', icon: 'home', to: '/', match: ['/'], links: [{ to: '/', label: 'Accueil' }] },
  { label: 'Techniques', icon: 'book', to: '/bibliotheque', match: ['/bibliotheque', '/capsule', '/bagage', '/enchainements', '/ressources'],
    links: [{ to: '/bibliotheque', label: 'Bibliothèque' }, { to: '/bagage', label: 'Mon arsenal technique' }, { to: '/enchainements', label: 'Enchaînements' }, { to: '/ressources', label: 'Mes ressources' }] },
  { label: 'Progression', icon: 'trend', to: '/progression', match: ['/progression', '/conquistas', '/chief-of-staff', '/referentiel', '/correspondances'],
    links: [{ to: '/progression', label: 'Ma progression' }, { to: '/conquistas', label: 'Mes accomplissements' }, { to: '/chief-of-staff', label: 'Mes objectifs' }, { to: '/referentiel', label: 'Référentiel' }, { to: '/correspondances', label: 'Correspondances' }] },
  { label: 'Entraînement', icon: 'calendar', to: '/journal', match: ['/journal', '/note-audio', '/intensite', '/planning', '/saison'],
    links: [{ to: '/journal', label: 'Mes séances' }, { to: '/note-audio', label: 'Note audio' }, { to: '/intensite', label: 'Mon activité sportive' }, { to: '/planning', label: 'Planning du club' }, { to: '/saison', label: 'Ma saison' }] },
  { label: 'Inspiration', icon: 'play', to: '/inspiration', match: ['/inspiration', '/culture', '/presentes'],
    links: [{ to: '/inspiration', label: 'Combattants' }, { to: '/culture', label: 'Culture JJB' }, { to: '/presentes', label: 'Mes cadeaux' }] },
]

export function sectionFor(path: string): Section | null {
  if (path === '/') return SECTIONS[0]
  return SECTIONS.slice(1).find((s) => s.match.some((m) => path === m || path.startsWith(`${m}/`))) ?? null
}

const STAFF_LINKS: NavItem[] = [{ to: '/cours', label: 'Cours' }, { to: '/admin', label: 'Administration' }]

export function profileLinks(role: Role | null | undefined): NavItem[] {
  return canManage(role) ? STAFF_LINKS : []
}

export function isRole(v: unknown): v is Role {
  return v === 'admin' || v === 'dirigeant' || v === 'eleve'
}

export function canManage(role: Role | null | undefined): boolean {
  return role === 'admin' || role === 'dirigeant'
}

export function roleLabel(role: Role): string {
  return { admin: 'Admin', dirigeant: 'Dirigeant', eleve: 'Élève' }[role]
}


