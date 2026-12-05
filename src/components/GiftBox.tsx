/* Coffret Presentes : carton noir, ruban or patiné, emblème 柔 (dessin original, sans visuel tiers). */
export default function GiftBox({ state = 'idle', dim = false, className = '' }: { state?: 'idle' | 'opening'; dim?: boolean; className?: string }) {
  return (
    <div className={`relative mx-auto ${className} ${dim ? 'opacity-40 grayscale' : ''}`} aria-hidden="true">
      {!dim && <div className="gift-idle absolute inset-[-12%] rounded-full bg-gold/25 blur-3xl" />}
      <svg viewBox="0 0 240 240" className={`relative h-full w-full drop-shadow-[0_20px_30px_rgba(0,0,0,.7)] ${state === 'opening' ? 'gift-shake' : ''}`}>
        <defs>
          <linearGradient id="gb-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9CB8C" /><stop offset=".5" stopColor="#C9A15B" /><stop offset="1" stopColor="#8E6C31" /></linearGradient>
          <linearGradient id="gb-box" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2A2621" /><stop offset="1" stopColor="#0E0C0A" /></linearGradient>
          <pattern id="gb-tex" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="none" /><rect width="2" height="6" fill="rgba(255,255,255,.03)" /></pattern>
        </defs>
        <rect x="38" y="104" width="164" height="118" rx="8" fill="url(#gb-box)" />
        <rect x="38" y="104" width="164" height="118" rx="8" fill="url(#gb-tex)" />
        <rect x="108" y="104" width="24" height="118" fill="url(#gb-gold)" />
        <g className={state === 'opening' ? 'gift-lid-open' : ''} style={{ transformOrigin: '120px 100px' }}>
          <rect x="30" y="80" width="180" height="32" rx="6" fill="url(#gb-box)" />
          <rect x="30" y="80" width="180" height="32" rx="6" fill="url(#gb-tex)" />
          <rect x="106" y="80" width="28" height="32" fill="url(#gb-gold)" />
          <path d="M120 80c-14-30-52-38-56-18-3 15 28 20 56 18zM120 80c14-30 52-38 56-18 3 15-28 20-56 18z" fill="none" stroke="url(#gb-gold)" strokeWidth="9" strokeLinejoin="round" />
          <circle cx="120" cy="80" r="8" fill="url(#gb-gold)" />
        </g>
        <circle cx="120" cy="164" r="30" fill="#0E0C0A" stroke="url(#gb-gold)" strokeWidth="3" />
        <text x="120" y="176" textAnchor="middle" fontSize="34" fill="url(#gb-gold)" fontFamily="serif">柔</text>
      </svg>
    </div>
  )
}
