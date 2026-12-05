import { useState, type ReactNode } from 'react'

/* Emplacement visuel : photo autorisée si fournie, sinon composition graphique carbone + emblème or. */
export default function Visual({ src, alt = '', className = '', emblem = '柔', tone = 'gold', children }: {
  src?: string | null; alt?: string; className?: string; emblem?: string; tone?: 'gold' | 'blood'; children?: ReactNode
}) {
  const [failed, setFailed] = useState<string | null>(null)
  const photo = src && failed !== src ? src : null
  return (
    <div className={`carbon relative overflow-hidden ${className}`} data-visual={photo ? 'photo' : 'placeholder'}>
      {photo ? (
        <img src={photo} alt={alt} onError={() => setFailed(photo)} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      ) : (
        <div aria-hidden="true" className="absolute inset-0">
          <div className={`absolute -right-6 -top-10 h-56 w-56 rounded-full blur-3xl ${tone === 'blood' ? 'bg-blood/25' : 'bg-gold/15'}`} />
          <div className="brand-pattern absolute inset-0 opacity-40" />
          <span className="font-fight absolute -right-2 bottom-[-0.15em] select-none text-[9rem] leading-none text-gold/10 not-italic">{emblem}</span>
        </div>
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-carbon via-carbon/30 to-transparent" />
      {children && <div className="relative h-full">{children}</div>}
    </div>
  )
}
