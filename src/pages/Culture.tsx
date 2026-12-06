import { useEffect, useState } from 'react'
import type { GiftItem } from '../types'
import { listRows, markGiftViewed } from '../lib/api'
import { categoryMeta, featureOfTheDay, GIFT_CATEGORIES, interleaveByCategory } from '../lib/gifts'
import { todayIso } from '../lib/dates'
import Visual from '../components/Visual'
import { visualUrl } from '../lib/visuals'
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

  const chip = (on: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm transition ${on ? 'gold font-semibold' : 'border border-line bg-panel text-bone'}`
  const feature = filter ? visible[0] ?? null : featureOfTheDay(visible, todayIso())
  const others = visible.filter((g) => g !== feature)
  const rest = filter ? others : interleaveByCategory(others)

  return (
    <div className="space-y-5">
      {feature ? (
        <button type="button" onClick={() => show(feature)} className="block w-full text-left">
          <Visual src={feature.media_url && /\.(jpe?g|png|webp|avif)$/i.test(feature.media_url) ? feature.media_url : visualUrl('culture-cover')} emblem={categoryMeta(feature.category).emoji} className="h-80 rounded-3xl border border-line [&_img]:sepia-[.35]">
            <div className="flex h-full flex-col justify-end p-5">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">{filter ? categoryMeta(feature.category).label : `À la une · ${categoryMeta(feature.category).label}`}</span>
              <span className="mt-1 font-display text-3xl leading-tight text-bone">{feature.title}</span>
              {feature.teaser && <span className="mt-1 text-sm text-stone-700">{feature.teaser}</span>}
              {feature.is_test && <span className="mt-2 self-start rounded bg-amber-200 px-1.5 text-[10px] font-semibold text-amber-900">TEST</span>}
              <span className="gold absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full text-xl" aria-hidden="true">→</span>
            </div>
          </Visual>
        </button>
      ) : (
        <Visual src={visualUrl('culture-cover')} className="h-72 rounded-3xl border border-line">
          <div className="flex h-full flex-col justify-end p-5">
            <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Culture JJB</span>
            <span className="mt-1 font-display text-3xl leading-tight text-bone">L'histoire, la culture et l'esprit du JJB</span>
            <span className="mt-1 text-sm text-stone-700">Les premiers articles arrivent bientôt. Chaque contribution t'en fera découvrir un en cadeau.</span>
          </div>
        </Visual>
      )}
      <div className="flex items-center gap-2">
        <div className="-mx-1 flex flex-1 gap-2 overflow-x-auto px-1 pb-1">
          <button type="button" aria-pressed={filter === null} onClick={() => setFilter(null)} className={chip(filter === null)}>Tout</button>
          {present.map((c) => (
            <button key={c.value} type="button" aria-pressed={filter === c.value} onClick={() => setFilter(c.value)} className={chip(filter === c.value)}>{c.emoji} {c.label}</button>
          ))}
        </div>
        <button type="button" onClick={surprise} className="gold shrink-0 rounded-full px-4 py-2 text-sm font-semibold">🎲 Surprends-moi</button>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6">
        {rest.map((g) => {
          const m = categoryMeta(g.category)
          return (
            <li key={g.id}>
              <button type="button" onClick={() => show(g)} className="block h-full w-full text-left">
                <Visual src={g.media_url && /\.(jpe?g|png|webp|avif)$/i.test(g.media_url) ? g.media_url : null} emblem={m.emoji} className="h-full min-h-40 rounded-2xl border border-line">
                  <div className="flex h-full flex-col justify-end p-3">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-gold">{m.label}</span>
                    <span className="mt-0.5 font-display text-lg leading-tight text-bone">{g.title}</span>
                    {g.is_test && <span className="mt-1 self-start rounded bg-amber-200 px-1.5 text-[10px] font-semibold text-amber-900">TEST</span>}
                  </div>
                </Visual>
              </button>
            </li>
          )
        })}
      </ul>
      {shown && <GiftReveal gift={shown} onClose={() => setShown(null)} />}
    </div>
  )
}
