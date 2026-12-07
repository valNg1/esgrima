import { useEffect, useState } from 'react'
import type { GiftEvent, GiftItem, GiftMark } from '../types'
import { listRows, openGift, setGiftFavorite } from '../lib/api'
import { categoryMeta, GIFT_CATEGORIES } from '../lib/gifts'
import GiftBox from '../components/GiftBox'
import { haptic } from '../lib/haptics'
import { Chevron, IconGift } from '../components/Icons'
import { visibleGifts } from '../lib/env'
import GiftReveal from '../components/GiftReveal'

type Filter = { kind: 'all' } | { kind: 'fav' } | { kind: 'cat'; value: string }

const chip = (on: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${on ? 'gold font-semibold' : 'border border-line bg-panel text-bone'}`

export default function Presentes() {
  const [events, setEvents] = useState<GiftEvent[]>([])
  const [catalog, setCatalog] = useState<Map<string, GiftItem>>(new Map())
  const [favorites, setFavorites] = useState<Set<string>>(new Set())
  const [filter, setFilter] = useState<Filter>({ kind: 'all' })
  const [loaded, setLoaded] = useState(false)
  const [shown, setShown] = useState<GiftItem | null>(null)
  const [opening, setOpening] = useState<string | null>(null)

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

  function start(ev: GiftEvent) {
    setOpening(ev.id)
    haptic([20, 40, 20])
    setTimeout(() => { setOpening(null); void open(ev) }, 600)
  }

  function toggleFavorite(id: string) {
    const next = !favorites.has(id)
    const apply = (on: boolean) => setFavorites((s) => { const n = new Set(s); if (on) n.add(id); else n.delete(id); return n })
    apply(next)
    setGiftFavorite(id, next).catch(() => apply(!next))
  }

  return (
    <div>
      <header className="mb-2">
        <h1 className="flex items-center gap-3 font-display text-4xl text-bone"><span className="text-gold"><IconGift className="h-8 w-8" /></span>Mes cadeaux</h1>
        <p className="mt-1 text-sm text-ash">Ouvre tes cadeaux et laisse-toi surprendre.</p>
      </header>
      <section className="mx-auto mb-8 max-w-xl">
        <h2 className="sr-only">À découvrir ({todo.length})</h2>
        <GiftBox state={opening ? 'opening' : 'idle'} dim={todo.length === 0} className="h-64 w-64" />
        {todo.length > 0 ? (
          <>
            <button type="button" aria-label="Ouvrir le cadeau" disabled={!!opening} onClick={() => start(todo[todo.length - 1])}
              className="gold mt-4 flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl font-display text-xl transition active:scale-[0.99]">
              <IconGift />Ouvrir mon cadeau
            </button>
            <p className="mt-2 text-center text-xs text-ash">{todo.length > 1 ? `${todo.length} cadeaux à découvrir — ouvre-les maintenant ou plus tard.` : 'Ouvre-le maintenant ou garde-le pour plus tard.'}</p>
          </>
        ) : (
          <p className="mt-4 rounded-2xl border border-line bg-panel p-4 text-center text-sm text-ash">{loaded && events.length === 0 ? 'Ajoute une expérience, une ressource ou une technique : ton premier cadeau t’attend.' : 'Tous tes cadeaux sont ouverts. Ta prochaine contribution t’en offrira un nouveau.'}</p>
        )}
        <a href="#collection" className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-panel px-4 py-3.5">
          <span className="text-gold"><IconGift /></span>
          <span className="flex-1 font-display text-lg text-bone">Mes cadeaux</span>
          <span className="text-sm text-ash">{openedAll.length}</span>
          <Chevron className="h-5 w-5 text-ash" />
        </a>
      </section>
      <section id="collection" className="scroll-mt-20">
        <h2 className="mb-3 font-display text-2xl text-bone">Déjà ouverts ({openedAll.length})</h2>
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
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
          {opened.map(({ ev, g }) => {
            const m = categoryMeta(g.category)
            const fav = favorites.has(g.id)
            return (
              <li key={ev.id} className="relative">
                <button type="button" onClick={() => setShown(g)} className="carbon flex h-full min-h-36 w-full flex-col justify-end rounded-2xl border border-line p-4 text-left">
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
