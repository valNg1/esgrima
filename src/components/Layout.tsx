import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useSession } from '../lib/session'
import { navForRole, roleLabel } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { seasonalTheme } from '../lib/theme'
import { todayIso } from '../lib/dates'

const MOBILE = [
  { to: '/', label: 'Accueil', icon: '⌂' },
  { to: '/bibliotheque', label: 'Capsules', icon: '▦' },
  { to: '/journal', label: 'Journal', icon: '✎' },
  { to: '/ressources', label: 'Ressources', icon: '▶' },
]

export default function Layout() {
  const { member, email } = useSession()
  const [open, setOpen] = useState(false)
  const theme = seasonalTheme(todayIso())
  const items = member ? navForRole(member.role) : []
  const link = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 text-sm transition ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`

  return (
    <div className="min-h-screen bg-sand lg:flex" style={{ ['--color-season' as string]: theme.accent }}>
      <aside className="relative bg-brand-green text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-15" aria-hidden="true" />
        <div className="relative flex items-center justify-between px-5 py-4 lg:py-6">
          <NavLink to="/" className="font-display text-xl tracking-[0.2em]">ESGRIMA<span className="text-brand-yellow">.</span></NavLink>
          <button className="text-sm text-white/80 lg:hidden" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{open ? 'Fermer' : 'Plus'}</button>
        </div>
        <nav aria-label="Navigation principale" className={`${open ? 'block' : 'hidden'} relative px-3 pb-4 lg:block lg:flex-1`}>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={link} onClick={() => setOpen(false)}>{n.label}</NavLink>
          ))}
        </nav>
        <div className={`${open ? 'block' : 'hidden'} relative border-t border-white/15 px-5 py-4 text-xs text-white/70 lg:block`}>
          {member && <span className="inline-block rounded-full bg-brand-yellow px-2 py-0.5 font-medium text-ink">{roleLabel(member.role)}</span>}
          <p className="mt-2 truncate">{member?.display_name ?? email}</p>
          <p className="mt-1 text-white/50">Saison · {theme.name}</p>
          <button className="mt-2 underline hover:text-white" onClick={() => void supabase.auth.signOut()}>Déconnexion</button>
        </div>
        <span className="absolute inset-x-0 bottom-0 h-1 lg:hidden" style={{ backgroundColor: 'var(--color-season)' }} aria-hidden="true" />
      </aside>
      <main className="flex-1 px-4 pb-28 pt-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl"><Outlet /></div>
      </main>
      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-sand-dark bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {MOBILE.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.to === '/'} className={({ isActive }) => `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'font-semibold text-brand-green' : 'text-stone-500'}`}>
            <span aria-hidden="true" className="text-lg leading-none">{m.icon}</span>{m.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
