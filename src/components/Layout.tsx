import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useSession } from '../lib/session'
import { navForRole, roleLabel } from '../lib/roles'
import { supabase } from '../lib/supabase'

export default function Layout() {
  const { member, email } = useSession()
  const [open, setOpen] = useState(false)
  const items = member ? navForRole(member.role) : []
  const link = ({ isActive }: { isActive: boolean }) =>
    `block rounded-md px-3 py-2 text-sm transition ${isActive ? 'bg-white/10 text-white' : 'text-stone-400 hover:text-white hover:bg-white/5'}`

  return (
    <div className="min-h-screen lg:flex">
      <aside className="bg-ink text-white lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:flex lg:flex-col">
        <div className="flex items-center justify-between px-5 py-4 lg:py-6">
          <NavLink to="/" className="font-display text-xl tracking-[0.2em]">ESGRIMA</NavLink>
          <button className="lg:hidden text-sm text-stone-300" aria-expanded={open} onClick={() => setOpen((o) => !o)}>Menu</button>
        </div>
        <nav aria-label="Navigation principale" className={`${open ? 'block' : 'hidden'} px-3 pb-4 lg:block lg:flex-1`}>
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.to === '/'} className={link} onClick={() => setOpen(false)}>{n.label}</NavLink>
          ))}
        </nav>
        <div className={`${open ? 'block' : 'hidden'} border-t border-white/10 px-5 py-4 text-xs text-stone-400 lg:block`}>
          {member && <span className="inline-block rounded-full bg-accent/20 px-2 py-0.5 text-accent-soft">{roleLabel(member.role)}</span>}
          <p className="mt-2 truncate">{member?.display_name ?? email}</p>
          <button className="mt-2 underline hover:text-white" onClick={() => void supabase.auth.signOut()}>Déconnexion</button>
        </div>
      </aside>
      <main className="flex-1 px-4 py-6 sm:px-8 lg:py-10">
        <div className="mx-auto max-w-6xl"><Outlet /></div>
      </main>
    </div>
  )
}
