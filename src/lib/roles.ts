import type { Role } from '../types'

export interface NavItem {
  to: string
  label: string
}

const ALL: (NavItem & { staffOnly?: boolean })[] = [
  { to: '/', label: 'Dashboard' },
  { to: '/chief-of-staff', label: 'Chief of Staff' },
  { to: '/bibliotheque', label: 'Bibliothèque' },
  { to: '/ressources', label: 'Mes ressources' },
  { to: '/presentes', label: 'Presentes' },
  { to: '/culture', label: 'Culture JJB' },
  { to: '/referentiel', label: 'Référentiel' },
  { to: '/correspondances', label: 'Correspondances' },
  { to: '/journal', label: 'Journal' },
  { to: '/cours', label: 'Cours' },
  { to: '/saison', label: 'Saison' },
  { to: '/enchainements', label: 'Enchaînements' },
  { to: '/admin', label: 'Administration', staffOnly: true },
]

export function isRole(v: unknown): v is Role {
  return v === 'admin' || v === 'dirigeant' || v === 'eleve'
}

export function canManage(role: Role | null | undefined): boolean {
  return role === 'admin' || role === 'dirigeant'
}

export function roleLabel(role: Role): string {
  return { admin: 'Admin', dirigeant: 'Dirigeant', eleve: 'Élève' }[role]
}

export function navForRole(role: Role): NavItem[] {
  return ALL.filter((n) => !n.staffOnly || canManage(role)).map(({ to, label }) => ({ to, label }))
}
