export function HeartEnvelope({ className = "h-16 w-16" }) {
  return (
    <svg viewBox="0 0 80 70" className={className} aria-hidden="true">
      <path d="M22 6 l4 9 M40 2 l0 10 M58 6 l-4 9" stroke="#C84E35" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(8 40 40)">
        <rect x="14" y="20" width="52" height="38" rx="6" fill="#FFFDF8" stroke="#29241F" strokeWidth="2.5" />
        <path d="M14 26 L40 44 L66 26" fill="none" stroke="#29241F" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M40 36 c-2.5-3-7-2.2-7 1.4 0 2.6 3.6 5 7 7.6 3.4-2.6 7-5 7-7.6 0-3.6-4.5-4.4-7-1.4z" fill="#C84E35" />
      </g>
    </svg>
  );
}

export function EnvelopeFace({ className = "h-14 w-14" }) {
  return (
    <svg viewBox="0 0 64 54" className={className} aria-hidden="true">
      <rect x="4" y="6" width="56" height="42" rx="6" fill="#FFFDF8" stroke="#29241F" strokeWidth="2.4" />
      <path d="M6 12 L32 30 L58 12" fill="none" stroke="#29241F" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6 14 l14 10 M58 14 l-14 10" stroke="#C84E35" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 4" />
      <circle cx="26" cy="36" r="1.8" fill="#29241F" />
      <circle cx="38" cy="36" r="1.8" fill="#29241F" />
      <path d="M28 41 q4 3 8 0" fill="none" stroke="#29241F" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SadEnvelope({ className = "h-20 w-24" }) {
  return (
    <svg viewBox="0 0 96 80" className={className} aria-hidden="true">
      <path d="M14 20 l-4 -8 M30 12 l-1 -9 M46 10 l2 -9" stroke="#B78B41" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="8" y="24" width="64" height="44" rx="6" fill="#F5EBD5" stroke="#29241F" strokeWidth="2.4" transform="rotate(-6 40 46)" />
      <g transform="rotate(-6 40 46)">
        <circle cx="30" cy="46" r="2.2" fill="#29241F" />
        <circle cx="48" cy="46" r="2.2" fill="#29241F" />
        <path d="M32 56 q8 -5 14 1" fill="none" stroke="#29241F" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M12 30 L40 50 L68 30" fill="none" stroke="#29241F" strokeWidth="2" strokeLinejoin="round" />
      </g>
      <path d="M74 30 L94 52 M94 30 L74 52" stroke="#B93E30" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export function HappyHouse({ className = "h-24 w-28" }) {
  return (
    <svg viewBox="0 0 112 96" className={className} aria-hidden="true">
      <path d="M6 62 L34 34 L62 62" fill="none" stroke="#B93E30" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M12 60 L56 60 L56 88 L12 88 Z" fill="#FFFDF8" stroke="#29241F" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="30" y="68" width="14" height="20" fill="#C84E35" rx="2" />
      <path d="M92 24 l3.4 8.6 L104 34 l-8.6 3.4 L92 46 l-3.4 -8.6 L80 34 l8.6 -1.4 z" fill="#678253" />
      <path d="M2 92 q28 -8 54 0 t54 0" stroke="#78844A" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeDasharray="1 8" />
      <circle cx="70" cy="76" r="2" fill="#78844A" />
      <circle cx="80" cy="84" r="2" fill="#678253" />
    </svg>
  );
}

export function BrokenPin({ className = "h-20 w-20" }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <path d="M40 70 C40 70 20 46 20 32 a20 20 0 0 1 40 0 c0 14 -20 38 -20 38z" fill="#F5EBD5" stroke="#B93E30" strokeWidth="3" />
      <path d="M31 25 l18 18 M49 25 l-18 18" stroke="#B93E30" strokeWidth="4.4" strokeLinecap="round" />
    </svg>
  );
}

export function MailboxMini({ className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect x="8" y="14" width="26" height="18" rx="9" fill="#C84E35" />
      <path d="M21 14 v18" stroke="#FFFDF8" strokeWidth="2" />
      <path d="M8 23 a9 9 0 0 1 18 0" fill="#B93E30" opacity="0.35" />
      <rect x="20" y="32" width="4" height="10" fill="#716A60" />
      <rect x="34" y="6" width="3" height="14" rx="1.5" fill="#716A60" />
      <path d="M37 6 l8 3 -8 3z" fill="#C84E35" />
      <rect x="12" y="20" width="12" height="7" rx="2" fill="#FFFDF8" stroke="#29241F" strokeWidth="1.4" />
    </svg>
  );
}

export function Squiggle({ className = "h-3 w-24" }) {
  return (
    <svg viewBox="0 0 120 12" className={className} preserveAspectRatio="none" aria-hidden="true">
      <path d="M2 8 Q 12 2, 24 8 T 46 8 T 68 8 T 90 8 T 118 6" fill="none" stroke="#C84E35" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Sparkle({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <path d="M10 0 L12.3 7.7 L20 10 L12.3 12.3 L10 20 L7.7 12.3 L0 10 L7.7 7.7 Z" fill="#C84E35" />
    </svg>
  );
}

export function CloudShape({ className = "h-10 w-24" }) {
  return (
    <svg viewBox="0 0 96 40" className={className} aria-hidden="true">
      <path
        d="M20 34 a12 12 0 0 1 4 -23 a14 14 0 0 1 27 -3 a11 11 0 0 1 17 9 a10 10 0 0 1 6 17 z"
        fill="#EFE8DA"
      />
    </svg>
  );
}

export function PlantLeaf({ className = "h-10 w-10" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 38 C20 24 12 20 6 20 c0 8 6 16 14 18z" fill="#678253" opacity="0.85" />
      <path d="M20 38 C20 22 26 16 34 14 c1 9 -5 19 -14 24z" fill="#78844A" />
      <path d="M20 38 L20 24" stroke="#4c5f3a" strokeWidth="1.6" />
    </svg>
  );
}

export function StampFrame({ children, className = "", rotate = "-rotate-2" }) {
  return (
    <div className={`inline-block ${rotate} ${className}`}>
      <div className="rounded-[4px] bg-paper p-2 shadow-paper border border-line/70">
        <div className="border-[2px] border-dashed border-line rounded-[2px] p-2">{children}</div>
      </div>
    </div>
  );
}
