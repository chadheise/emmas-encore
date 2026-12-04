import { useId } from 'react'

export function LogoMark({ className = 'h-9 w-9' }: { className?: string }) {
  // Unique gradient ids: several logos render at once and one may be display:none.
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}p`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F17CA0" />
          <stop offset="1" stopColor="#B8235A" />
        </linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3D98F" />
          <stop offset="1" stopColor="#B08624" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${id}p)`} />
      {/* ticket */}
      <path
        d="M14 22a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v4a6 6 0 0 0 0 12v4a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4v-4a6 6 0 0 0 0-12z"
        fill="#FFFBF7"
      />
      <path d="M38 20v24" stroke="#F5B8C9" strokeWidth="2" strokeDasharray="3 3" />
      {/* star */}
      <path
        d="M26 24.5l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z"
        fill={`url(#${id}g)`}
      />
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="font-display text-xl leading-none font-bold tracking-tight">
      Scores <span className="text-pink-500 italic">on the</span> Doors
    </span>
  )
}
