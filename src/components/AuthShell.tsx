import type { ReactNode } from 'react'
import { Wordmark } from './Layout'

export default function AuthShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4">
        <p><Wordmark className="text-5xl" /><span className="mt-1 block text-xs uppercase tracking-[0.35em] text-ash">Jiu-Jitsu brésilien</span></p>
        <h1 className="font-display text-3xl text-bone">{title}</h1>
        {children}
      </div>
    </div>
  )
}
