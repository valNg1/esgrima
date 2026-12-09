import { RANKS } from '../lib/rank'

const portraits = [
  { frame: '#92919a', gi: '#30313a', turn: 0, mouth: 'M53 74q11 12 22 0' },
  { frame: '#d8d1b4', gi: '#686d76', turn: -6, mouth: 'M54 77q10 3 19-2' },
  { frame: '#55b6da', gi: '#164b67', turn: 8, mouth: 'M54 77l19-1' },
  { frame: '#c995fb', gi: '#4c325e', turn: 0, mouth: 'M53 77h22' },
  { frame: '#d39263', gi: '#533628', turn: -8, mouth: 'M54 77l19-2' },
  { frame: '#f9cf70', gi: '#232124', turn: 7, mouth: 'M54 76q10 5 19-2' },
]

export default function AvatarPilot() {
  return (
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold">Avatar M1 · Six statuts</h1>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {RANKS.map((rank, index) => {
          const { frame, gi, turn, mouth } = portraits[index]
          return (
            <li key={rank.id} className="rounded-xl border border-white/15 bg-black/25 p-3 text-center">
              <svg aria-hidden="true" viewBox="0 0 128 128" className="mx-auto w-full max-w-40">
                <circle cx="64" cy="64" r="60" fill="#191a1f" stroke={frame} strokeWidth="3" />
                <path d="M17 101 29 90 53 83h22l24 7 12 11a60 60 0 0 1-94 0Z" fill={gi} stroke="#100f12" strokeWidth="3" />
                <path d="m45 88 19 26 19-26m-19 26-4 9" fill="none" stroke={frame} strokeWidth="4" />
                <g transform={`translate(${turn} 0)`} stroke="#211318" strokeWidth="3" strokeLinejoin="round">
                  <path d="M53 75v13l11 9 11-9V75Z" fill="#aa624c" />
                  <path d="M40 43 48 30h32l8 13-2 27-9 13-13 6-13-6-9-13Z" fill="#cf8a69" />
                  <path d="M64 87 76 74l4-34 8 3-2 27-9 13Z" fill="#aa624c" stroke="none" />
                  <path d="m40 56-3-18 10-12 21-4 19 7 5 12-6 15-6-14-19 3-13-4Z" fill="#2c2025" />
                  <path d="m47 55 11 2m12 0 11-2M63 61l-3 9h6" fill="none" />
                  <path d={mouth} fill="none" strokeLinecap="round" />
                </g>
              </svg>
              <p className="mt-2 text-sm font-semibold">{rank.name}</p>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
