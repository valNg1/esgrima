import { useEffect, useState } from 'react'
import type { GiftItem } from '../types'
import { categoryMeta } from '../lib/gifts'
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
        className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-3xl bg-white shadow-2xl">
        {!shown && (
          <div aria-hidden className="flex h-64 flex-col items-center justify-center gap-3 bg-brand-green text-white">
            <span className="animate-bounce text-6xl">🎁</span>
            <span className="font-display text-xl">Abrindo…</span>
          </div>
        )}
        <div className={shown ? 'animate-[esg-pop_.35s_ease-out]' : 'sr-only'}>
          <div className="brand-pattern relative bg-brand-green px-6 pb-6 pt-8 text-white">
            <span className="absolute right-4 top-3 select-none text-2xl" aria-hidden>🟨🟢</span>
            <p className="text-sm uppercase tracking-[0.15em] text-brand-yellow">{meta.emoji} {meta.label}</p>
            <h2 id={titleId} className="mt-2 font-display text-2xl">{gift.title}</h2>
            {gift.teaser && <p className="mt-1 text-white/80">{gift.teaser}</p>}
          </div>
          <div className="space-y-4 p-6">
            {gift.is_test && <p className="rounded-lg bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Contenu de test — recette uniquement</p>}
            {embed && <iframe title={gift.title} src={embed} className="aspect-video w-full rounded-xl" allow="encrypted-media; picture-in-picture" allowFullScreen />}
            <p className="whitespace-pre-line leading-relaxed text-stone-700">{gift.body}</p>
            {gift.media_url && !embed && <a className="block text-brand-green underline" href={gift.media_url} target="_blank" rel="noreferrer">Voir le média</a>}
            {gift.source_label && (gift.source_url
              ? <a className="block text-sm text-stone-500 underline" href={gift.source_url} target="_blank" rel="noreferrer">Source : {gift.source_label}</a>
              : <p className="text-sm text-stone-500">Source : {gift.source_label}</p>)}
            <button type="button" onClick={onClose} className="w-full rounded-full bg-brand-green py-3 font-semibold text-white">Obrigado !</button>
          </div>
        </div>
      </div>
    </div>
  )
}
