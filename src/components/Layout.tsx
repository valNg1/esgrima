import { useState, type ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../lib/session'
import { profileLinks, roleLabel, SECTIONS, sectionFor } from '../lib/roles'
import { supabase } from '../lib/supabase'
import { seasonalTheme } from '../lib/theme'
import { todayIso } from '../lib/dates'
import { IconBook, IconCalendar, IconHome, IconPlay, IconTrend } from './Icons'

const ICONS: Record<string, (p: { className?: string }) => ReactNode> = {
  home: IconHome, book: IconBook, trend: IconTrend, calendar: IconCalendar, play: IconPlay,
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
    <div className="min-h-screen">
      {/* Sprint 1 UX 2.0 : barre horizontale en haut (PC), barre fixe en bas (mobile) — mêmes cinq entrées. */}
      <header className="sticky top-0 z-30 border-b border-line bg-carbon/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1760px] items-center justify-between gap-6 px-4 py-3 sm:px-6 lg:px-8 lg:py-0 xl:px-10 2xl:px-14">
          <NavLink to="/" aria-label="Esgrima — Accueil" className="lg:py-4"><Wordmark className="text-[1.7rem] lg:text-3xl" /></NavLink>
          <nav aria-label="Navigation principale" className="hidden flex-1 items-stretch justify-center gap-1 lg:flex">
            {SECTIONS.map((s) => {
              const Icon = ICONS[s.icon]
              const active = current?.label === s.label
              return (
                <NavLink key={s.label} to={s.to} aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2 border-b-2 px-4 py-5 text-[15px] font-semibold transition ${active ? 'border-gold text-gold-light' : 'border-transparent text-ash hover:text-bone'}`}>
                  <Icon className="h-5 w-5" />{s.label}
                </NavLink>
              )
            })}
          </nav>
          <div className="relative">
            <button type="button" aria-label="Profil" aria-expanded={profile} onClick={() => setProfile((o) => !o)}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-gold-dark text-sm font-bold uppercase text-carbon ring-2 ring-gold/30">{initial}</button>
            {profile && (
              <nav aria-label="Menu profil" className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-line bg-panel p-4 text-sm shadow-2xl">
                {member && <span className="gold inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold">{roleLabel(member.role)}</span>}
                <p className="mt-2 truncate text-bone">{member?.display_name ?? email}</p>
                {member?.display_name && email && <p className="truncate text-xs text-ash">{email}</p>}
                {staffLinks.length > 0 && (
                  <ul className="mt-3 space-y-1 border-t border-line pt-3">
                    {staffLinks.map((l) => (
                      <li key={l.to}><NavLink to={l.to} onClick={() => setProfile(false)} className={({ isActive }) => `block rounded-lg px-3 py-2 ${isActive ? 'bg-gold/10 text-gold-light' : 'text-ash hover:bg-coal hover:text-bone'}`}>{l.label}</NavLink></li>
                    ))}
                  </ul>
                )}
                <NavLink to="/compte" onClick={() => setProfile(false)} className="mt-3 block text-xs text-ash underline hover:text-bone">Mon compte</NavLink>
                <p className="mt-3 text-xs text-ash">Saison · {theme.name}</p>
                <button type="button" className="mt-2 text-xs text-ash underline hover:text-bone" onClick={() => void supabase.auth.signOut()}>Déconnexion</button>
              </nav>
            )}
          </div>
        </div>
      </header>
      <main className="min-w-0 px-4 pb-[calc(6rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:px-8 lg:pb-10 lg:pt-6 xl:px-10 2xl:px-14">
        <div className="mx-auto w-full max-w-[1760px]">
          {current && current.links.length > 1 && (
            <>
              <h1 className="mb-3 font-display text-3xl text-bone lg:hidden">{current.label}</h1>
              <nav aria-label={current.label} className="mb-5 flex flex-wrap gap-2">
                {current.links.map((l) => (
                  <NavLink key={l.to} to={l.to} end className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition ${isActive || (l.to === '/bibliotheque' && pathname.startsWith('/capsule')) ? 'gold' : 'border border-line bg-panel text-bone hover:border-gold/60'}`}>{l.label}</NavLink>
                ))}
              </nav>
            </>
          )}
          <div key={pathname} className="animate-[esg-pop_.25s_ease-out]"><Outlet /></div>
        </div>
      </main>
      <nav aria-label="Navigation mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-carbon/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {SECTIONS.map((s) => {
          const Icon = ICONS[s.icon]
          const active = current?.label === s.label
          return (
            <NavLink key={s.label} to={s.to} aria-current={active ? 'page' : undefined} className={`flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-0.5 text-[10.5px] leading-tight ${active ? 'font-semibold text-gold' : 'text-ash'}`}>
              <Icon className="h-6 w-6" /><span className="max-w-full truncate">{s.label}</span>
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
