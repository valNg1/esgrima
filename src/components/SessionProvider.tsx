import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { fetchMyMember } from '../lib/api'
import { claimMembership } from '../lib/onboarding'
import { SessionContext } from '../lib/session'
import type { Member } from '../types'

export default function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [member, setMember] = useState<Member | null>(null)

  const claimed = useRef<string | null>(null)

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    const user = data.session?.user ?? null
    setUserId(user?.id ?? null)
    setEmail(user?.email ?? null)
    try {
      let m = user ? await fetchMyMember() : null
      const fromEsgrima = (user?.user_metadata as { app?: string } | undefined)?.app === 'esgrima'
      if (user && !m && fromEsgrima && user.email_confirmed_at && claimed.current !== user.id) {
        claimed.current = user.id
        const out = await claimMembership()
        if (out.ok) m = await fetchMyMember()
      }
      setMember(m)
    } catch {
      setMember(null)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(() => {
      setTimeout(() => void refresh(), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [refresh])

  return <SessionContext.Provider value={{ loading, userId, email, member, refresh }}>{children}</SessionContext.Provider>
}
