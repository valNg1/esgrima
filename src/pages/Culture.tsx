import { useEffect, useState } from 'react'
import type { GiftItem } from '../types'
import { listRows, markGiftViewed } from '../lib/api'
import { categoryMeta, GIFT_CATEGORIES } from '../lib/gifts'
import { PageHeader } from '../components/ui'
import { visibleGifts } from '../lib/env'
import GiftReveal from '../components/GiftReveal'

export default function Culture() {
  const [items, setItems] = useState<GiftItem[]>([])
  const [filter, setFilter] = useState<string | null>(null)
  const [shown, setShown] = useState<GiftItem | null>(null)

  useEffect(() => {
    let active = true
    listRows<GiftItem>('giftCatalog').then((rows) => active && setItems(visibleGifts(rows.filter((r) => r.status === 'valide')))).catch(() => {})
    return () => { active = false }
  }, [])

  const present = GIFT_CATEGORIES.filter((c) => items.some((i) => i.category === c.value))
  const visible = filter ? items.filter((i) => i.category === filter) : items

  function show(g: GiftItem) {
    setShown(g)
    markGiftViewed(g.id).catch(() => {})
  }

  function surprise() {
    const pool = visible.length ? visible : items
    if (pool.length) show(pool[Math.floor(Math.random() * pool.length)])
  }

  return (
    <div>
      <PageHeader title="Culture JJB" subtitle="Histoires, mots, champions et coulisses du Jiu-Jitsu brésilien. À picorer librement."
        action={<button type="button" onClick={surprise} className="rounded-full bg-brand-yellow px-5 py-2 font-semibold text-brand-green">🎲 Surprends-moi</button>} />
      <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1">
        <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)} className={`shrink-0 rounded-full px-3 py-1 text-sm ${filter === null ? 'bg-brand-green text-white' : 'bg-white'}`}>Tout</button>
        {present.map((c) => (
          <button key={c.value} type="button" aria-pressed={filter === c.value} onClick={() => setFilter(c.value)}
            className={`shrink-0 rounded-full px-3 py-1 text-sm ${filter === c.value ? 'bg-brand-green text-white' : 'bg-white'}`}>{c.emoji} {c.label}</button>
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {visible.map((g, i) => {
          const m = categoryMeta(g.category)
          return (
            <li key={g.id} className={i % 5 === 0 ? 'col-span-2' : ''}>
              <button type="button" onClick={() => show(g)} className="brand-pattern flex h-full min-h-36 w-full flex-col justify-end rounded-2xl bg-brand-green p-4 text-left text-white shadow transition hover:scale-[1.02]">
                <span className="text-3xl" aria-hidden>{m.emoji}</span>
                <span className="mt-2 font-display text-lg leading-tight">{g.title}</span>
                {g.teaser && <span className="mt-1 text-xs text-white/75">{g.teaser}</span>}
                {g.is_test && <span className="mt-2 self-start rounded bg-amber-200 px-1.5 text-[10px] font-semibold text-amber-900">TEST</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {shown && <GiftReveal gift={shown} onClose={() => setShown(null)} />}
    </div>
  )
}
