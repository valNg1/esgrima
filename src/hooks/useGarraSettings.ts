import { useCallback, useState } from 'react'
import { loadGarraSettings, saveGarraSettings, type GarraSettings } from '../lib/garraSettings'

export function useGarraSettings(userId: string | null | undefined) {
  const [settings, setSettings] = useState<GarraSettings>(() => loadGarraSettings(userId ?? 'anonyme'))
  const update = useCallback((next: GarraSettings) => {
    saveGarraSettings(userId ?? 'anonyme', next)
    setSettings(loadGarraSettings(userId ?? 'anonyme'))
  }, [userId])
  return [settings, update] as const
}
