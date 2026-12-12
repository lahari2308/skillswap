/**
 * SkillSwap logo.
 * Two students: one shares a skill they KNOW (royal blue), the other wants to LEARN (light blue).
 * The two curved arrows show the skills being swapped between them.
 */
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="SkillSwap logo" fill="none">
      {/* top arrow: skill I can teach travels to my partner */}
      <path d="M13 17 C22 3 40 3 47.5 12.6" stroke="#2455D6" strokeWidth="4.5" strokeLinecap="round" />
      <polygon points="51.8,18.1 43.9,15.4 51.1,9.8" fill="#2455D6" />
      {/* bottom arrow: the skill I want to learn comes back to me */}
      <path d="M51 47 C42 61 24 61 16.5 51.4" stroke="#5B8CFF" strokeWidth="4.5" strokeLinecap="round" />
      <polygon points="12.2,45.9 20.1,48.6 12.9,54.2" fill="#5B8CFF" />
      {/* the two students */}
      <circle cx="17" cy="27" r="6" fill="#2455D6" />
      <path d="M7 46 A10 10 0 0 1 27 46 Z" fill="#2455D6" />
      <circle cx="47" cy="27" r="6" fill="#5B8CFF" />
      <path d="M37 46 A10 10 0 0 1 57 46 Z" fill="#5B8CFF" />
    </svg>
  )
}

/** Mark + the word SkillSwap. */
export default function Logo({ markClass = 'h-9 w-9', textClass = 'text-xl' }) {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold">
      <LogoMark className={markClass} />
      <span className={`${textClass} text-royal-dark`}>Skill<span className="text-royal">Swap</span></span>
    </span>
  )
}

/**
 * Faint background branding. Put it inside a parent that has "relative isolate" and give it
 * position classes, e.g. <Watermark className="absolute -right-6 top-0 w-44 opacity-[0.07]" />
 */
export function Watermark({ className = '' }) {
  return (
    <div aria-hidden="true" className={`pointer-events-none -z-10 select-none ${className}`}>
      <LogoMark className="h-full w-full" />
    </div>
  )
}
