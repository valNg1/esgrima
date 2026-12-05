import { useEffect, useState } from 'react'
import type { GiftEvent, GiftItem, GiftMark } from '../types'
import { listRows, openGift, setGiftFavorite } from '../lib/api'
import { categoryMeta, GIFT_CATEGORIES } from '../lib/gifts'
import { PageHeader } from '../components/ui'
import { visibleGifts } from '../lib/env'
import GiftReveal from '../components/GiftReveal'

type Filter = { kind: 'all' } | { kind: 'fav' } | { kind: 'cat'; value: string }

const chip = (on: boolean) => `shrink-0 rounded-full px-3 py-1.5 text-sm transition ${on ? 'bg-brand-green text-white' : 'bg-white text-stone-700 ring-1 ring-sand-dark'}`

export default function Presentes() {
  const [events, setEvents] = useState<GiftEvent[]>([])
  const [catalog, setCatalog] = useState<Map<string, GiftItem>>(new Map())
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<Filter>({ kind: 'all' })
  const [loaded, setLoaded] = useState(false)
  const [shown, setShown] = useState<GiftItem | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      listRows<GiftEvent>('giftEvents', { order: 'created_at', ascending: false }),
      listRows<GiftItem>('giftCatalog'),
      listRows<GiftMark>('giftMarks'),
    ]).then(([e, c, m]) => {
      if (!active) return
      setEvents(e.filter((x) => x.gift_id))
      setCatalog(new Map(visibleGifts(c).map((g) => [g.id, g])))
      setFavorites(new Set(m.filter((x) => x.favorite).map((x) => x.gift_id)))
      setLoaded(true)
    }).catch(() => active && setLoaded(true))
    return () => { active = false }
  }, [])

  const todo = events.filter((e) => !e.opened_at && !!e.gift_id && catalog.has(e.gift_id))
  const openedAll: { ev: GiftEvent; g: GiftItem }[] = []
  const seen = new Set<string>()
  for (const ev of events) {
    const g = ev.opened_at && ev.gift_id ? catalog.get(ev.gift_id) : undefined
    if (g && !seen.has(g.id)) { seen.add(g.id); openedAll.push({ ev, g }) }
  }
  const categories = GIFT_CATEGORIES.filter((c) => openedAll.some(({ g }) => g.category === c.value))
  const opened = openedAll.filter(({ g }) => filter.kind === 'all' || (filter.kind === 'fav' ? favorites.has(g.id) : g.category === filter.value))

  async function open(ev: GiftEvent) {
    const g = ev.gift_id ? catalog.get(ev.gift_id) : undefined
    if (g) setShown(g)
    setEvents((list) => list.map((x) => (x.id === ev.id ? { ...x, opened_at: new Date().toISOString() } : x)))
    try { await openGift(ev.id) } catch { /* réessayé à la prochaine ouverture */ }
  }

  function toggleFavorite(id: string) {
    const next = !favorites.has(id)
    const apply = (on: boolean) => setFavorites((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n })
    apply(next)
    setGiftFavorite(id, next).catch(() => apply(!next))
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
        <h2 className="mb-3 font-display text-xl text-brand-green">Déjà ouverts ({openedAll.length})</h2>
        {openedAll.length > 0 && (
          <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
            <button type="button" aria-pressed={filter.kind === 'all'} className={chip(filter.kind === 'all')} onClick={() => setFilter({ kind: 'all' })}>Tout</button>
            <button type="button" aria-pressed={filter.kind === 'fav'} className={chip(filter.kind === 'fav')} onClick={() => setFilter({ kind: 'fav' })}>♥ Mes favoris ({openedAll.filter(({ g }) => favorites.has(g.id)).length})</button>
            {categories.map((c) => {
              const on = filter.kind === 'cat' && filter.value === c.value
              return <button key={c.value} type="button" aria-pressed={on} className={chip(on)} onClick={() => setFilter({ kind: 'cat', value: c.value })}>{c.emoji} {c.label}</button>
            })}
          </div>
        )}
        {filter.kind === 'fav' && opened.length === 0 && <p className="text-sm text-stone-500">Touche ♡ sur un cadeau pour le retrouver ici.</p>}
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {opened.map(({ ev, g }) => {
            const m = categoryMeta(g.category)
            const fav = favorites.has(g.id)
            return (
              <li key={ev.id} className="relative">
                <button type="button" onClick={() => setShown(g)} className="flex h-full min-h-32 w-full flex-col justify-end rounded-2xl bg-white p-4 text-left shadow-sm ring-1 ring-sand-dark">
                  <span className="text-2xl" aria-hidden>{m.emoji}</span>
                  <span className="mt-1 text-[11px] uppercase tracking-wide text-stone-500">{m.label}</span>
                  <span className="mt-0.5 block font-semibold leading-tight">{g.title}</span>
                </button>
                <button type="button" aria-pressed={fav} aria-label={fav ? `Retirer « ${g.title} » des favoris` : `Ajouter « ${g.title} » aux favoris`}
                  onClick={() => toggleFavorite(g.id)} className={`absolute right-2 top-2 flex h-10 w-10 items-center justify-center rounded-full text-xl transition active:scale-90 ${fav ? 'text-red-500' : 'text-stone-300'}`}>{fav ? '♥' : '♡'}</button>
              </li>
            )
          })}
        </ul>
      </section>
      {shown && <GiftReveal gift={shown} onClose={() => setShown(null)} />}
    </div>
  )
}
