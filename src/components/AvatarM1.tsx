import { useId, type ReactNode } from 'react'

/*
 * ESG-0096 — pilote graphique du morphotype M1 sur les six statuts Fighter (proposition soumise à validation PO).
 * Dessin original en SVG local (aucune ressource externe, aucun coût). Même visage de base (mâchoire, yeux, nez, coupe dégradée) ;
 * seuls évoluent l'expression, l'orientation, la tenue, le cadre et la lumière. Aucun protège-dents, aucun texte, aucun XP.
 */
import { M1_LOOKS, type Expression, type M1Look, type Orientation, type Outfit } from '../lib/avatarM1'

const INK = '#0E0D0B'
const SKIN = '#C98B63'
const SKIN_SHADE = '#A56A47'
const HAIR = '#1C1416'
const HAIR_FADE = '#4A3A40'

const OUTFITS: Record<Outfit, { body: string; trim: string; kind: 'rash' | 'gi' }> = {
  'rashguard-noir': { body: '#17171C', trim: '#8C8579', kind: 'rash' },
  'kimono-blanc': { body: '#ECE8DC', trim: '#BDB6A2', kind: 'gi' },
  'rashguard-vert-jaune': { body: '#0A7A35', trim: '#FFDF00', kind: 'rash' },
  'kimono-marine': { body: '#1B2B52', trim: '#E9E4D3', kind: 'gi' },
  'kimono-noir-or': { body: '#111113', trim: '#C9A15B', kind: 'gi' },
  'kimono-noir-or-champion': { body: '#0D0D0F', trim: '#E6C988', kind: 'gi' },
}

function Eye({ cx, cy, s = 1, look }: { cx: number; cy: number; s?: number; look: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s} ${s})`}>
      <path d="M-22 2 Q0 -16 22 2 Q0 14 -22 2 Z" fill="#F4EFE4" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <circle cx={look} cy="1" r="9.5" fill="#2A1A14" />
      <circle cx={look + 3.5} cy="-2.5" r="3" fill="#F4EFE4" />
      <path d="M-24 1 Q0 -19 24 1" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
    </g>
  )
}

const BROWS: Record<Expression, { l: string; r: string; w: number }> = {
  sourire: { l: 'M190 204 Q214 188 240 200', r: 'M272 200 Q298 188 322 204', w: 9 },
  determine: { l: 'M188 198 L242 214', r: 'M270 214 L324 198', w: 11 },
  serieux: { l: 'M190 206 L242 206', r: 'M270 206 L322 206', w: 11 },
  veteran: { l: 'M188 202 L242 212', r: 'M270 198 Q298 190 324 202', w: 12 },
}

const BROWS_FAR: Record<Expression, string> = {
  sourire: 'M288 208 Q306 198 328 208',
  determine: 'M284 216 L330 202',
  serieux: 'M286 210 L330 208',
  veteran: 'M286 204 Q306 196 330 206',
}

const MOUTHS: Record<Expression, string> = {
  sourire: 'M226 318 Q256 346 288 318',
  determine: 'M228 324 Q256 330 284 322',
  serieux: 'M230 324 L282 324',
  veteran: 'M228 326 Q256 322 286 316',
}

function Face({ expression }: { expression: Expression }) {
  const b = BROWS[expression]
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="168" cy="238" rx="17" ry="30" fill={SKIN} stroke={INK} strokeWidth="6" />
      <ellipse cx="344" cy="238" rx="17" ry="30" fill={SKIN_SHADE} stroke={INK} strokeWidth="6" />
      <path d="M163 226 Q172 238 164 254" fill="none" stroke={SKIN_SHADE} strokeWidth="5" />
      <path d="M170 206 C168 146 206 104 256 104 C306 104 344 146 342 206 L338 268 C334 316 300 352 256 360 C212 352 178 316 174 268 Z" fill={SKIN} stroke={INK} strokeWidth="6" />
      <path d="M342 206 L338 268 C334 316 300 352 256 360 C282 330 296 292 298 252 C300 226 318 214 342 206 Z" fill={SKIN_SHADE} opacity=".55" />
      <path d="M166 214 C158 140 196 92 256 90 C316 92 354 140 346 214 C336 178 322 160 304 150 C282 140 230 140 208 150 C190 160 176 178 166 214 Z" fill={HAIR} stroke={INK} strokeWidth="6" />
      <path d="M168 212 C170 192 178 176 190 164 L194 214 Z" fill={HAIR_FADE} opacity=".3" />
      <path d="M344 212 C342 192 334 176 322 164 L318 214 Z" fill={HAIR_FADE} opacity=".3" />
      <path d="M214 122 C234 108 268 106 298 120" fill="none" stroke={HAIR_FADE} strokeWidth="4" opacity=".7" />
      <Eye cx={214} cy={226} look={1} />
      <Eye cx={298} cy={226} look={1} />
      <path d={b.l} fill="none" stroke={HAIR} strokeWidth={b.w} />
      <path d={b.r} fill="none" stroke={HAIR} strokeWidth={b.w} />
      <path d="M262 240 L252 284 Q250 294 262 294 Q274 294 278 286" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M264 244 L280 286 Q272 296 262 294 Z" fill={SKIN_SHADE} opacity=".55" />
      <path d={MOUTHS[expression]} fill="none" stroke={INK} strokeWidth="6" />
      {expression === 'sourire' && <path d="M236 330 Q256 340 276 330" fill="none" stroke={SKIN_SHADE} strokeWidth="4" />}
      {expression === 'veteran' && <path d="M210 268 Q204 286 212 304 M302 268 Q308 286 300 304" fill="none" stroke={SKIN_SHADE} strokeWidth="4" />}
    </g>
  )
}

function Face34({ expression }: { expression: Expression }) {
  const b = BROWS[expression]
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <ellipse cx="180" cy="240" rx="15" ry="29" fill={SKIN} stroke={INK} strokeWidth="6" />
      <path d="M182 206 C180 146 216 104 266 104 C314 104 346 140 346 194 L346 250 C344 304 312 350 268 360 C224 352 188 316 184 268 Z" fill={SKIN} stroke={INK} strokeWidth="6" />
      <path d="M346 194 L346 250 C344 304 312 350 268 360 C292 330 310 296 312 262 C314 232 330 210 346 194 Z" fill={SKIN_SHADE} opacity=".55" />
      <path d="M176 214 C168 142 206 92 266 90 C320 92 356 134 350 206 C340 174 326 160 308 152 C286 142 236 142 214 152 C196 162 184 180 176 214 Z" fill={HAIR} stroke={INK} strokeWidth="6" />
      <path d="M178 212 C180 192 188 176 200 164 L204 214 Z" fill={HAIR_FADE} opacity=".3" />
      <path d="M222 124 C244 110 278 108 306 122" fill="none" stroke={HAIR_FADE} strokeWidth="4" opacity=".7" />
      <Eye cx={226} cy={228} look={3} />
      <Eye cx={306} cy={228} s={0.78} look={4} />
      <path d={b.l} transform="translate(12 2)" fill="none" stroke={HAIR} strokeWidth={b.w} />
      <path d={BROWS_FAR[expression]} fill="none" stroke={HAIR} strokeWidth={b.w - 2} />
      <path d="M274 240 L266 284 Q266 296 280 296 Q294 296 300 288" fill="none" stroke={INK} strokeWidth="5" />
      <path d="M276 246 L302 286 Q292 298 278 296 Z" fill={SKIN_SHADE} opacity=".55" />
      <path d={MOUTHS[expression]} transform="translate(22 0) scale(.92 1)" fill="none" stroke={INK} strokeWidth="6" />
      {expression === 'veteran' && <path d="M216 270 Q210 288 218 306" fill="none" stroke={SKIN_SHADE} strokeWidth="4" />}
    </g>
  )
}

function Profile({ expression }: { expression: Expression }) {
  const brow = expression === 'serieux' ? 'M300 204 L336 208' : expression === 'sourire' ? 'M300 206 Q320 194 338 204' : 'M298 200 L338 212'
  const mouth = expression === 'sourire' ? 'M326 320 Q336 332 346 318' : expression === 'veteran' ? 'M322 322 L344 316' : 'M322 322 L344 320'
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M196 236 C190 160 222 104 280 104 C318 106 340 138 342 176 C342 190 346 200 350 214 L342 230 L360 270 C362 280 352 286 344 286 L348 298 C348 306 342 308 340 310 L344 324 C342 338 332 348 318 352 L302 358 C288 376 252 378 232 356 C208 334 198 292 196 236 Z" fill={SKIN} stroke={INK} strokeWidth="6" />
      <path d="M196 236 C198 292 208 334 232 356 C252 378 288 376 302 358 C270 350 244 330 236 296 C230 268 226 246 196 236 Z" fill={SKIN_SHADE} opacity=".55" />
      <path d="M192 252 C178 150 220 92 284 92 C328 94 350 134 348 174 C332 150 304 142 276 146 C250 150 238 172 236 202 L234 238 C218 236 202 244 192 252 Z" fill={HAIR} stroke={INK} strokeWidth="6" />
      <path d="M196 246 C194 222 202 198 214 182 L226 236 Z" fill={HAIR_FADE} opacity=".3" />
      <path d="M236 116 C256 104 292 104 318 120" fill="none" stroke={HAIR_FADE} strokeWidth="4" opacity=".7" />
      <ellipse cx="246" cy="252" rx="18" ry="32" fill={SKIN} stroke={INK} strokeWidth="6" />
      <path d="M242 238 Q252 250 244 268" fill="none" stroke={SKIN_SHADE} strokeWidth="5" />
      <Eye cx={318} cy={226} s={0.85} look={7} />
      <path d={brow} fill="none" stroke={HAIR} strokeWidth="11" />
      <path d={mouth} fill="none" stroke={INK} strokeWidth="6" />
      <path d="M312 270 Q324 284 340 284" fill="none" stroke={SKIN_SHADE} strokeWidth="4" />
      {expression === 'veteran' && <path d="M296 262 Q300 284 308 300" fill="none" stroke={SKIN_SHADE} strokeWidth="4" />}
    </g>
  )
}

function Body({ outfit, orientation, accent }: { outfit: Outfit; orientation: Orientation; accent: string }) {
  const o = OUTFITS[outfit]
  const scale = orientation === 'face' ? 1 : orientation === 'trois-quarts' ? 0.92 : 0.74
  const shift = orientation === 'face' ? 0 : orientation === 'trois-quarts' ? 14 : 44
  const champion = outfit === 'kimono-noir-or-champion'
  const neck = orientation === 'profil' ? 'M232 338 L238 406 L306 406 L300 346 Z' : 'M214 330 L214 410 L298 410 L298 330 Z'
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={neck} fill={SKIN_SHADE} stroke={INK} strokeWidth="6" />
      <g transform={`translate(${shift} 0) translate(256 0) scale(${scale} 1) translate(-256 0)`}>
        <path d="M40 520 C52 446 116 404 196 392 L316 392 C396 404 460 446 472 520 Z" fill={o.body} stroke={INK} strokeWidth="6" />
        {o.kind === 'rash' ? (
          <g>
            <path d="M196 392 Q256 446 316 392" fill="none" stroke={o.trim} strokeWidth="9" />
            <path d="M92 452 C110 430 140 414 170 404 M420 452 C402 430 372 414 342 404" fill="none" stroke={o.trim} strokeWidth="9" />
            <path d="M120 520 L136 456 M392 520 L376 456" fill="none" stroke={accent} strokeWidth="6" opacity=".8" />
          </g>
        ) : (
          <g>
            <path d="M196 392 L266 506 L230 520 L150 520 L190 430 Z" fill={o.body} stroke={o.trim} strokeWidth={champion ? 9 : 7} />
            <path d="M316 392 L246 506 L286 520 L360 520 L322 430 Z" fill={o.body} stroke={o.trim} strokeWidth={champion ? 9 : 7} />
            <path d="M196 392 L256 480 L316 392" fill="none" stroke={INK} strokeWidth="6" />
            {outfit === 'kimono-blanc' && <path d="M206 410 L250 474 M306 410 L262 474" fill="none" stroke="#BDB6A2" strokeWidth="5" />}
            {outfit.startsWith('kimono-noir') && (
              <g fill="none" stroke={o.trim} strokeWidth={champion ? 5 : 3.5} opacity=".95">
                <path d="M96 470 q22 -18 44 0 M120 486 q18 -14 36 0 M372 470 q22 -18 44 0 M356 486 q18 -14 36 0" />
                {champion && <path d="M66 504 L126 428 M446 504 L386 428 M226 468 L246 500 M286 468 L266 500" strokeWidth="9" />}
              </g>
            )}
          </g>
        )}
      </g>
    </g>
  )
}

function Frame({ look, id }: { look: M1Look; id: string }) {
  const { accent, ring, light } = look
  const rays = ring >= 6
  return (
    <g>
      <rect width="512" height="512" fill="#12100D" />
      <rect width="512" height="512" fill={`url(#${id}-glow)`} />
      <g fill={accent} opacity={0.12 + light * 0.18}>
        {Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => <circle key={`${r}-${c}`} cx={330 + c * 30 + (r % 2) * 15} cy={360 + r * 26} r={Math.max(1, 5 - r * 0.6)} />))}
      </g>
      {rays && <g stroke={accent} strokeWidth="10" opacity=".28" strokeLinecap="round">{Array.from({ length: 18 }, (_, i) => <path key={i} d="M256 256 L256 -40" transform={`rotate(${i * 20} 256 256)`} />)}</g>}
    </g>
  )
}

export default function AvatarM1({ statusId, label, className = 'h-full w-full' }: { statusId: string; label?: string; className?: string }): ReactNode {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const look = M1_LOOKS.find((l) => l.statusId === statusId) ?? M1_LOOKS[0]
  const id = `m1${uid}`
  const Head = look.orientation === 'face' ? Face : look.orientation === 'trois-quarts' ? Face34 : Profile
  const ringW = 4 + look.ring * 2.2
  return (
    <svg viewBox="0 0 512 512" className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} data-status={look.statusId} data-orientation={look.orientation} data-expression={look.expression}>
      <defs>
        <clipPath id={`${id}-clip`}><circle cx="256" cy="256" r="244" /></clipPath>
        <radialGradient id={`${id}-glow`} cx="50%" cy="38%" r="55%">
          <stop offset="0" stopColor={look.accent} stopOpacity={0.18 + look.light * 0.5} />
          <stop offset="1" stopColor={look.accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        <Frame look={look} id={id} />
        <g transform="translate(256 296) scale(1.1) translate(-256 -286)">
          <Body outfit={look.outfit} orientation={look.orientation} accent={look.accent} />
          <Head expression={look.expression} />
        </g>
        <path d="M176 330 C200 372 232 388 256 390" fill="none" stroke={look.accent} strokeWidth="6" opacity={look.light * 0.7} strokeLinecap="round" />
      </g>
      <circle cx="256" cy="256" r="244" fill="none" stroke={look.accent} strokeWidth={ringW} />
      {look.ring >= 2 && <circle cx="256" cy="256" r={244 - ringW - 4} fill="none" stroke={look.accent} strokeWidth="2.5" opacity=".7" />}
    </svg>
  )
}

