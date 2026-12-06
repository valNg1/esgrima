import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../lib/session'
import { profileLinks, roleLabel, SECTIONS, sectionFor } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { seasonalTheme } from '../lib/theme'
import { todayIso } from '../lib/dates'
import { IconDiscover, IconHome, IconParcours, IconTechniques } from './Icons'

const ICONS: Record<string, (p: { className?: string }) => ReactNode> = {
  Accueil: IconHome, Techniques: IconTechniques, 'Mon parcours': IconParcours, Découvrir: IconDiscover,
}

export function Wordmark({ className = 'text-2xl' }: { className?: string }) {
  return <span className={`font-fight tracking-tight text-bone ${className}`}>Esgrima</span>
}

export default function Layout() {
  const { member, email } = useSession()
  const { pathname } = useLocation()
  const [profile, setProfile] = useState(false)
  const theme = seasonalTheme(todayIso())
  const current = sectionFor(pathname)
  const staffLinks = profileLinks(member?.role)
  const initial = (member?.display_name ?? email ?? '?').slice(0, 1)

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 z-30 border-b border-line bg-carbon/90 backdrop-blur lg:flex lg:h-screen lg:w-64 lg:shrink-0 lg:flex-col lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-4 py-3 lg:px-6 lg:py-7">
          <NavLink to="/" aria-label="ESGRIMA — Accueil"><Wordmark className="text-[1.7rem] lg:text-4xl" /></NavLink>
          <button type="button" aria-label="Profil" aria-expanded={profile} onClick={() => setProfile((o) => !o)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold-dark text-sm font-bold uppercase text-carbon ring-2 ring-gold/30">{initial}</button>
        </div>
        <nav aria-label="Navigation principale" className="hidden px-3 lg:block lg:flex-1">
          {SECTIONS.map((s) => {
            const Icon = ICONS[s.label]
            const active = current?.label === s.label
            return (
              <NavLink key={s.label} to={s.to} className={() => `mb-1 flex items-center gap-3 rounded-xl px-3 py-3 text-[15px] transition ${active ? 'bg-gold/10 text-gold-light' : 'text-ash hover:bg-panel hover:text-bone'}`}>
                <Icon className="h-5 w-5" />{s.label}
              </NavLink>
            )
          })}
        </nav>
        {profile && (
          <nav aria-label="Menu profil" className="absolute right-3 top-14 z-50 w-64 rounded-2xl border border-line bg-panel p-4 text-sm shadow-2xl lg:static lg:m-3 lg:w-auto">
            {member && <span className="gold inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">{roleLabel(member.role)}</span>}
            <p className="mt-2 truncate text-bone">{member?.display_name ?? email}</p>
            {staffLinks.length > 0 && (
              <ul className="mt-3 space-y-1 border-t border-line pt-3">
                {staffLinks.map((l) => (
                  <li key={l.to}><NavLink to={l.to} onClick={() => setProfile(false)} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-gold/10 text-gold-light' : 'text-ash hover:bg-coal hover:text-bone'}`}>{l.label}</NavLink></li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-ash">Saison · {theme.name}</p>
            <button type="button" className="mt-2 text-xs text-ash underline hover:text-bone" onClick={() => void supabase.auth.signOut()}>Déconnexion</button>
          </nav>
        )}
      </aside>
      <main className="min-w-0 flex-1 px-4 pb-28 pt-4 sm:px-6 lg:px-8 lg:py-8 xl:px-10 2xl:px-14">
        <div className="mx-auto w-full max-w-[1760px]">
          {current && current.links.length > 1 && (
            <>
              <h1 className="mb-3 font-display text-3xl text-bone lg:hidden">{current.label}</h1>
              <nav aria-label={current.label} className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1">
                {current.links.map((l) => (
                  <NavLink key={l.to} to={l.to} className={({ isActive }) => `shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${isActive || (l.to === '/bibliotheque' && pathname.startsWith('/capsule')) ? 'gold' : 'border border-line bg-panel text-bone hover:border-gold/60'}`}>{l.label}</NavLink>
                ))}
              </nav>
            </>
          )}
          <div key={pathname} className="animate-[esg-pop_.25s_ease-out]"><Outlet /></div>
        </div>
      </main>
      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-line bg-carbon/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {SECTIONS.map((s) => {
          const Icon = ICONS[s.label]
          const active = current?.label === s.label
          return (
            <NavLink key={s.label} to={s.to} aria-current={active ? 'page' : undefined} className={`flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] ${active ? 'font-semibold text-gold' : 'text-ash'}`}>
              <Icon className="h-6 w-6" />{s.label}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
