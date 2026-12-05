const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

export function IconHome({ className = 'h-6 w-6' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path {...p} d="M3 11.5 12 4l9 7.5M5.5 9.8V20h4.5v-5.5h4V20h4.5V9.8" /></svg>
}
export function IconTechniques({ className = 'h-6 w-6' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><circle {...p} cx="7.5" cy="7.5" r="3" /><circle {...p} cx="16.5" cy="7.5" r="3" /><circle {...p} cx="7.5" cy="16.5" r="3" /><circle {...p} cx="16.5" cy="16.5" r="3" /></svg>
}
export function IconParcours({ className = 'h-6 w-6' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path {...p} d="M5 20V13M10 20V8M15 20v-6M20 20V4" /></svg>
}
export function IconDiscover({ className = 'h-6 w-6' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><circle {...p} cx="11" cy="11" r="6.5" /><path {...p} d="m20 20-4.2-4.2" /></svg>
}
export function IconGift({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path {...p} d="M4 11h16v9H4zM3 7.5h18V11H3zM12 7.5V20M12 7.5S10.5 3.5 8 4.2 7.8 7.5 12 7.5zm0 0s1.5-4 4-3.3.2 3.3-4 3.3z" /></svg>
}
export function IconTarget({ className = 'h-7 w-7' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><circle {...p} cx="12" cy="12" r="8.5" /><circle {...p} cx="12" cy="12" r="4.5" /><path {...p} d="M12 12 20 4M16.5 4H20v3.5" /></svg>
}
export function Chevron({ className = 'h-5 w-5' }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} aria-hidden="true"><path {...p} d="m9 5 7 7-7 7" /></svg>
}
