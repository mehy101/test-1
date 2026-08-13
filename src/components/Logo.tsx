export function Logo({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <defs>
        <linearGradient id="s2c-logo" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6366f1" />
          <stop offset="1" stopColor="#8b5cf6" />
        </linearGradient>
      </defs>
      <rect x="8" y="12" width="48" height="44" rx="10" fill="url(#s2c-logo)" />
      <rect x="8" y="12" width="48" height="14" rx="10" fill="#4f46e5" />
      <rect x="20" y="6" width="5" height="12" rx="2.5" fill="#312e81" />
      <rect x="39" y="6" width="5" height="12" rx="2.5" fill="#312e81" />
      {/* AI spark + book arrow merging into calendar */}
      <path d="M22 40l8-8 8 8" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M30 32v14" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}
