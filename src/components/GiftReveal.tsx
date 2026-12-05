import { useEffect, useState } from 'react'
import type { GiftItem } from '../types'
import { categoryMeta } from '../lib/gifts'
import GiftBox from './GiftBox'
import { youtubeEmbedUrl } from '../lib/resources'

export default function GiftReveal({ gift, onClose, animate = true }: { gift: GiftItem; onClose: () => void; animate?: boolean }) {
  const [shown, setShown] = useState(!animate)
  useEffect(() => {
    if (shown) return
    const t = setTimeout(() => setShown(true), 650)
    return () => clearTimeout(t)
  }, [shown])
  const meta = categoryMeta(gift.category)
  const embed = gift.media_url ? youtubeEmbedUrl(gift.media_url) : null
  const titleId = `gift-${gift.id}`
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} onClick={(e) => e.stopPropagation()}
        className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-panel shadow-2xl">
        {!shown && (
          <div aria-hidden className="carbon flex h-72 flex-col items-center justify-center gap-3">
            <GiftBox state="opening" className="h-40 w-40" />
            <span className="font-display text-xl text-gold-light">Abrindo…</span>
          </div>
        )}
        <div className={shown ? 'animate-[esg-pop_.35s_ease-out]' : 'sr-only'}>
          <div className="carbon relative border-b border-line px-6 pb-6 pt-8">
            <span className="brand-pattern absolute inset-0 opacity-50" aria-hidden />
            <p className="relative text-sm uppercase tracking-[0.15em] text-gold">{meta.emoji} {meta.label}</p>
            <h2 id={titleId} className="relative mt-2 font-display text-3xl leading-tight text-bone">{gift.title}</h2>
            {gift.teaser && <p className="relative mt-1 text-ash">{gift.teaser}</p>}
          </div>
          <div className="space-y-4 p-6">
            {gift.is_test && <p className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Contenu de test — recette uniquement</p>}
            {embed && <iframe title={gift.title} src={embed} className="aspect-video w-full rounded-xl" allow="encrypted-media; picture-in-picture" allowFullScreen />}
            <p className="whitespace-pre-line text-[17px] leading-relaxed text-stone-800">{gift.body}</p>
            {gift.media_url && !embed && <a className="block text-brand-green underline" href={gift.media_url} target="_blank" rel="noreferrer">Voir le média</a>}
            {gift.source_label && (gift.source_url
              ? <a className="block text-sm text-stone-500 underline" href={gift.source_url} target="_blank" rel="noreferrer">Source : {gift.source_label}</a>
              : <p className="text-sm text-stone-500">Source : {gift.source_label}</p>)}
            <button type="button" onClick={onClose} className="gold w-full rounded-2xl py-3 font-display text-lg">Obrigado !</button>
          </div>
        </div>
      </div>
    </div>
  )
}
