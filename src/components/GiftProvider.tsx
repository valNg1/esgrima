import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import type { GiftItem } from '../types'
import { fetchGift, grantGift, openGift } from '../lib/api'
import GiftReveal from './GiftReveal'

interface GiftsApi { offer: (eventKey: string) => Promise<void> }
const GiftsContext = createContext<GiftsApi>({ offer: async () => {} })

// eslint-disable-next-line react-refresh/only-export-components
export function useGifts(): GiftsApi { return useContext(GiftsContext) }

interface Pending { eventId: string; giftId: string }

export default function GiftProvider({ children }: { children: ReactNode }) {
  const [pending, setPending] = useState<Pending | null>(null)
  const [revealed, setRevealed] = useState<GiftItem | null>(null)

  const offer = useCallback(async (eventKey: string) => {
    try {
      const r = await grantGift(eventKey)
      if (r && r.created && r.gift_id) setPending({ eventId: r.event_id, giftId: r.gift_id })
    } catch {
      // Le cadeau ne doit jamais bloquer la contribution.
    }
  }, [])

  async function openNow() {
    if (!pending) return
    const p = pending
    setPending(null)
    try {
      const g = await fetchGift(p.giftId)
      if (g) setRevealed(g)
      await openGift(p.eventId)
    } catch {
      // Reste « à découvrir » dans Presentes.
    }
  }

  return (
    <GiftsContext.Provider value={{ offer }}>
      {children}
      {pending && (
        <div role="status" aria-label="Cadeau reçu" className="fixed inset-x-3 bottom-20 z-40 mx-auto flex max-w-md animate-[esg-pop_.35s_ease-out] items-center gap-3 rounded-2xl border border-gold/50 bg-panel p-3 text-bone shadow-2xl shadow-black sm:bottom-6">
          <span className="gift-idle text-3xl" aria-hidden>🎁</span>
          <p className="flex-1 text-sm"><strong className="block font-display text-lg text-gold-light">Un cadeau pour toi !</strong>Merci pour ta contribution.</p>
          <button type="button" onClick={() => void openNow()} className="gold rounded-full px-4 py-2 text-sm font-semibold">Ouvrir</button>
          <button type="button" onClick={() => setPending(null)} className="text-xs text-ash underline">Plus tard</button>
        </div>
      )}
      {revealed && <GiftReveal gift={revealed} onClose={() => setRevealed(null)} />}
    </GiftsContext.Provider>
  )
}
