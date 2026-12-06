export function PostboxMark({ className = "h-8 w-8" }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="#C84E35" />
      <path d="M7 12.5 L16 19 L25 12.5" fill="none" stroke="#FFFDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="7" y="9" width="18" height="14" rx="3" fill="none" stroke="#FFFDF8" strokeWidth="2.2" />
      <circle cx="24" cy="8" r="3" fill="#F5EBD5" stroke="#C84E35" strokeWidth="1" />
    </svg>
  );
}

export function Wordmark({ className = "" }) {
  return (
    <span className={`font-display font-semibold tracking-tight ${className}`}>
      postbox<span className="text-postal">.</span>
    </span>
  );
}

export default function Logo({ markClass = "h-8 w-8", textClass = "text-2xl", className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <PostboxMark className={markClass} />
      <Wordmark className={textClass} />
    </span>
  );
}
