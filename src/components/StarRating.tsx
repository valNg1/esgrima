import { haptic } from '../lib/haptics'
import { useId } from 'react'
import { STAR_LABELS } from '../lib/ratings'

const sizes = { sm: 'h-4 w-4', md: 'h-7 w-7', lg: 'h-11 w-11' }

function Star({ filled, className }: { filled: boolean; className: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"
        className={filled ? 'fill-brand-yellow stroke-[#D9A514]' : 'fill-transparent stroke-stone-300'} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  )
}

type Props = { value: number | null; label: string; size?: keyof typeof sizes; labels?: readonly string[] } & ({ readOnly: true; onChange?: never } | { readOnly?: false; onChange: (v: number) => void })

export default function StarRating({ value, label, size = 'md', labels = STAR_LABELS, readOnly, onChange }: Props) {
  const name = useId()
  if (readOnly) {
    return (
      <span role="img" aria-label={`${label} : ${value ?? 0} sur 5`} className="inline-flex">
        {[1, 2, 3, 4, 5].map((n) => <Star key={n} filled={!!value && n <= value} className={sizes[size]} />)}
      </span>
    )
  }
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="cursor-pointer rounded-full p-0.5 transition active:scale-90 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-blue">
          <input type="radio" name={name} className="sr-only" checked={value === n} onChange={() => { haptic(); onChange?.(n) }} onClick={() => { if (value === n) onChange?.(n) }}
            aria-label={`${n} étoile${n > 1 ? 's' : ''} — ${labels[n - 1]}`} />
          <Star filled={!!value && n <= value} className={sizes[size]} />
        </label>
      ))}
    </div>
  )
}
