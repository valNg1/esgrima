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

export const SECTIONS: Section[] = [
  { label: 'Accueil', icon: '⌂', to: '/', match: ['/', '/intensite', '/bagage', '/progression', '/conquistas'], links: [{ to: '/', label: 'Accueil' }] },
  { label: 'Techniques', icon: '▦', to: '/bibliotheque', match: ['/bibliotheque', '/capsule', '/enchainements', '/correspondances', '/referentiel'],
    links: [{ to: '/bibliotheque', label: 'Capsules' }, { to: '/enchainements', label: 'Enchaînements' }, { to: '/correspondances', label: 'Correspondances' }, { to: '/referentiel', label: 'Référentiel' }] },
  { label: 'Mon parcours', icon: '✎', to: '/journal', match: ['/journal', '/chief-of-staff', '/ressources', '/saison'],
    links: [{ to: '/journal', label: 'Séances' }, { to: '/chief-of-staff', label: 'À réviser' }, { to: '/ressources', label: 'Mes ressources' }, { to: '/saison', label: 'Saison' }] },
  { label: 'Découvrir', icon: '✦', to: '/culture', match: ['/culture', '/presentes', '/planning'],
    links: [{ to: '/culture', label: 'Culture JJB' }, { to: '/presentes', label: 'Presentes' }, { to: '/planning', label: 'Planning' }] },
]

export function sectionFor(path: string): Section | null {
  if (path === '/' || SECTIONS[0].match.slice(1).some((m) => path === m || path.startsWith(`${m}/`))) return SECTIONS[0]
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


