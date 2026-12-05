import type { ReactNode } from 'react'

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-sand-dark pb-5">
      <div>
        <h1 className="font-display text-3xl text-brand-green sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-stone-500">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-sand-dark bg-white p-5 ${className}`}>{children}</section>
}

export function CardTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.15em] text-stone-500">{children}</h2>
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <Card>
      <p className="text-xs uppercase tracking-[0.15em] text-stone-500">{label}</p>
      <p className="mt-2 font-display text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-stone-400">{hint}</p>}
    </Card>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500">{children}</p>
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'warn' | 'ok' | 'accent' }) {
  const tones = {
    neutral: 'bg-stone-100 text-stone-700',
    warn: 'bg-amber-100 text-amber-900',
    ok: 'bg-emerald-100 text-emerald-900',
    accent: 'bg-brand-green/10 text-brand-green',
  }
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-sm text-stone-700">
      <span className="mb-1 block">{label}</span>
      {children}
    </label>
  )
}

export function ErrorText({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-red-700">{error}</p> : null
}

export function Loading() {
  return <p className="text-sm text-stone-500">Chargement…</p>
}
