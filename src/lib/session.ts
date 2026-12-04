import { createContext, useContext } from 'react'
import type { Member } from '../types'

export interface SessionState {
  loading: boolean
  userId: string | null
  email: string | null
  member: Member | null
  refresh: () => Promise<void>
}

export const SessionContext = createContext<SessionState>({
  loading: true,
  userId: null,
  email: null,
  member: null,
  refresh: async () => {},
})

export function useSession(): SessionState {
  return useContext(SessionContext)
}
