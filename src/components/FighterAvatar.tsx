import { useState } from 'react'
import { avatarUrl, statusKeyAt } from '../lib/avatars'

function Silhouette() {
  return (
    <svg viewBox="0 0 512 512" className="h-full w-full" aria-hidden="true">
      <rect width="512" height="512" fill="#14110E" />
      <circle cx="256" cy="200" r="86" fill="#2A241D" />
      <path d="M72 512 C84 392 160 330 256 330 C352 330 428 392 440 512 Z" fill="#2A241D" />
    </svg>
  )
}

export default function FighterAvatar({ morphotype, statusIndex, label, base, className = 'h-full w-full' }: {
  morphotype: string | null | undefined; statusIndex: number; label: string; base?: string; className?: string
}) {
  const src = avatarUrl(morphotype, statusKeyAt(statusIndex), base)
  const [failed, setFailed] = useState<string | null>(null)
  const visible = src && failed !== src
  return (
    <span className={`block overflow-hidden rounded-2xl ${className}`} role={visible ? undefined : 'img'} aria-label={visible ? undefined : label}>
      {visible
        ? <img src={src} alt={label} width={512} height={512} loading="lazy" decoding="async" className="h-full w-full object-cover" onError={() => setFailed(src)} />
        : <Silhouette />}
    </span>
  )
}

