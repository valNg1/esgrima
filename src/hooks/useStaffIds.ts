import { useEffect, useState } from 'react'
import { fetchStaffIds } from '../lib/api'

export function useStaffIds(): ReadonlySet<string> | null {
  const [ids, setIds] = useState<ReadonlySet<string> | null>(null)
  useEffect(() => {
    let active = true
    fetchStaffIds().then((r) => { if (active) setIds(new Set(r)) }).catch(() => { if (active) setIds(new Set()) })
    return () => { active = false }
  }, [])
  return ids
}
