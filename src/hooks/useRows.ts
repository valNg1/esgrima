import { useCallback, useEffect, useState } from 'react'
import { listRows, type TableKey } from '../lib/api'

export function useRows<T>(key: TableKey, order?: string, ascending = true) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    listRows<T>(key, { order, ascending })
      .then((r) => {
        if (!active) return
        setRows(r)
        setError(null)
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof Error ? e.message : String(e))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [key, order, ascending])

  const reload = useCallback(async () => {
    try {
      setRows(await listRows<T>(key, { order, ascending }))
      setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [key, order, ascending])

  return { rows, setRows, loading, error, reload }
}
