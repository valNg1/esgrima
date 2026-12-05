import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../lib/session'
import { profileLinks, roleLabel, SECTIONS, sectionFor } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { seasonalTheme } from '../lib/theme'
import { todayIso } from '../lib/dates'

export default function Layout() {
  const { member, email } = useSession()
  const { pathname } = useLocation()
  const [profile, setProfile] = useState(false)
  const theme = seasonalTheme(todayIso())
  const current = sectionFor(pathname)
  const staffLinks = profileLinks(member?.role)
  const sideLink = (active: boolean) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition ${active ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`

  return (
    <div className="min-h-screen bg-sand lg:flex" style={{ ['--color-season' as string]: theme.accent }}>
      <aside className="relative bg-brand-green text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
        <div className="brand-pattern pointer-events-none absolute inset-0 opacity-15" aria-hidden="true" />
        <div className="relative flex items-center justify-between px-5 py-4 lg:py-6">
          <NavLink to="/" className="font-display text-xl tracking-[0.2em]">ESGRIMA<span className="text-brand-yellow">.</span></NavLink>
          <button type="button" aria-label="Profil" aria-expanded={profile} onClick={() => setProfile((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-sm font-semibold uppercase">{(member?.display_name ?? email ?? '?').slice(0, 1)}</button>
        </div>
        <nav aria-label="Navigation principale" className="relative hidden px-3 pb-4 lg:block lg:flex-1">
          {SECTIONS.map((s) => (
            <NavLink key={s.label} to={s.to} className={() => sideLink(current?.label === s.label)}>
              <span aria-hidden="true" className="w-4 text-center">{s.icon}</span>{s.label}
            </NavLink>
          ))}
        </nav>
        {profile && (
          <nav aria-label="Menu profil" className="relative border-t border-white/15 px-5 py-4 text-sm text-white/80">
            {member && <span className="inline-block rounded-full bg-brand-yellow px-2 py-0.5 text-xs font-medium text-ink">{roleLabel(member.role)}</span>}
            <p className="mt-2 truncate text-xs">{member?.display_name ?? email}</p>
            {staffLinks.length > 0 && (
              <ul className="mt-3 space-y-1">
                {staffLinks.map((l) => <li key={l.to}><NavLink to={l.to} onClick={() => setProfile(false)} className={({ isActive }) => sideLink(isActive)}>{l.label}</NavLink></li>)}
              </ul>
            )}
            <p className="mt-3 text-xs text-white/50">Saison · {theme.name}</p>
            <button type="button" className="mt-2 text-xs underline hover:text-white" onClick={() => void supabase.auth.signOut()}>Déconnexion</button>
          </nav>
        )}
        <span className="absolute inset-x-0 bottom-0 h-1 lg:hidden" style={{ backgroundColor: 'var(--color-season)' }} aria-hidden="true" />
      </aside>
      <main className="flex-1 px-4 pb-28 pt-4 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl">
          {current && current.links.length > 1 && (
            <nav aria-label={current.label} className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
              {current.links.map((l) => (
                <NavLink key={l.to} to={l.to} className={({ isActive }) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${isActive || (l.to === '/bibliotheque' && pathname.startsWith('/capsule')) ? 'bg-brand-green text-white' : 'bg-white text-stone-600 ring-1 ring-sand-dark'}`}>{l.label}</NavLink>
              ))}
            </nav>
          )}
          <Outlet />
        </div>
      </main>
      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-sand-dark bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {SECTIONS.map((s) => {
          const active = current?.label === s.label
          return (
            <NavLink key={s.label} to={s.to} aria-current={active ? 'page' : undefined} className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] ${active ? 'font-semibold text-brand-green' : 'text-stone-500'}`}>
              <span aria-hidden="true" className="text-lg leading-none">{s.icon}</span>{s.label}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
