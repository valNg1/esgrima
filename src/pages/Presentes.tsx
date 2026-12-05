import { useEffect, useState } from 'react'
import type { GiftEvent, GiftItem } from '../types'
import { listRows, openGift } from '../lib/api'
import { categoryMeta } from '../lib/gifts'
import { PageHeader } from '../components/ui'
import GiftReveal from '../components/GiftReveal'

export default function Presentes() {
  const [events, setEvents] = useState<GiftEvent[]>([])
  const [catalog, setCatalog] = useState<Map<string, GiftItem>>(new Map())
  const [loaded, setLoaded] = useState(false)
  const [shown, setShown] = useState<GiftItem | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([listRows<GiftEvent>('giftEvents', { order: 'created_at', ascending: false }), listRows<GiftItem>('giftCatalog')]).then(([e, c]) => {
      if (!active) return
      setEvents(e.filter((x) => x.gift_id))
      setCatalog(new Map(c.map((g) => [g.id, g])))
      setLoaded(true)
    }).catch(() => active && setLoaded(true))
    return () => { active = false }
  }, [])

  const todo = events.filter((e) => !e.opened_at)
  const opened = events.filter((e) => e.opened_at)

  async function open(ev: GiftEvent) {
    const g = ev.gift_id ? catalog.get(ev.gift_id) : undefined
    if (g) setShown(g)
    setEvents((list) => list.map((x) => (x.id === ev.id ? { ...x, opened_at: new Date().toISOString() } : x)))
    try { await openGift(ev.id) } catch { /* réessayé à la prochaine ouverture */ }
  }

  return (
    <div>
      <PageHeader title="Presentes" subtitle="Un cadeau à chaque nouvelle contribution. Ouvre-les quand tu veux." />
      {loaded && events.length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-stone-500">Ajoute une expérience, une ressource ou une capsule : ton premier presente t’attend 🎁</p>}
      <section className="mb-8">
        <h2 className="mb-3 font-display text-xl text-brand-green">À découvrir ({todo.length})</h2>
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5">
          {todo.map((ev) => (
            <li key={ev.id}>
              <button type="button" aria-label="Ouvrir le cadeau" onClick={() => void open(ev)}
                className="flex aspect-square w-full items-center justify-center rounded-2xl bg-brand-green text-4xl shadow transition hover:-rotate-3 hover:scale-105">🎁</button>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="mb-3 font-display text-xl text-brand-green">Déjà ouverts ({opened.length})</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {opened.map((ev) => {
            const g = ev.gift_id ? catalog.get(ev.gift_id) : undefined
            if (!g) return null
            const m = categoryMeta(g.category)
            return (
              <li key={ev.id}>
                <button type="button" onClick={() => setShown(g)} className="w-full rounded-2xl border border-sand-dark bg-white p-4 text-left">
                  <span className="text-xs uppercase tracking-wide text-stone-500">{m.emoji} {m.label}</span>
                  <span className="mt-1 block font-semibold">{g.title}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </section>
      {shown && <GiftReveal gift={shown} onClose={() => setShown(null)} />}
    </div>
  )
}
