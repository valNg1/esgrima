import { createClient } from '@supabase/supabase-js'
import { uatTargetError } from './uatGuard'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const targetBlockedReason = uatTargetError(supabaseUrl)

export const supabase = createClient(targetBlockedReason ? 'https://uat-non-configure.invalid' : supabaseUrl, targetBlockedReason ? 'bloque' : supabaseAnonKey, {
  auth: { storageKey: 'esgrima-auth' },
})
