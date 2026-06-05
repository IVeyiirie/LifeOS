export function HeroIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 320"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden
    >
      <circle cx="200" cy="160" r="120" stroke="currentColor" strokeWidth="1.5" className="text-primary/30" />
      <circle cx="200" cy="160" r="80" stroke="currentColor" strokeWidth="1.5" className="text-primary/50" />
      <circle cx="200" cy="160" r="40" fill="currentColor" className="text-primary/20" />
      <path
        d="M200 40 L200 80 M200 240 L200 280 M40 160 L80 160 M320 160 L360 160"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="text-primary/40"
      />
      <circle cx="120" cy="100" r="8" fill="currentColor" className="text-info/60" />
      <circle cx="280" cy="120" r="6" fill="currentColor" className="text-success/60" />
      <circle cx="260" cy="220" r="10" fill="currentColor" className="text-warning/60" />
      <circle cx="100" cy="210" r="7" fill="currentColor" className="text-primary/60" />
      <path
        d="M120 100 L200 160 M280 120 L200 160 M260 220 L200 160 M100 210 L200 160"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 4"
        className="text-border"
      />
      <rect x="170" y="145" width="60" height="30" rx="8" stroke="currentColor" strokeWidth="1.5" className="text-foreground/60" />
      <path d="M185 160 L195 170 L215 150" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary" />
    </svg>
  );
}

export function NotesIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <rect x="12" y="8" width="40" height="48" rx="4" stroke="currentColor" strokeWidth="1.5" className="text-primary/70" />
      <path d="M20 20 H44 M20 28 H40 M20 36 H36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-foreground/40" />
      <circle cx="48" cy="16" r="6" stroke="currentColor" strokeWidth="1.5" className="text-info/60" />
    </svg>
  );
}

export function HabitsIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <rect x="14" y="14" width="36" height="36" rx="8" stroke="currentColor" strokeWidth="1.5" className="text-success/60" />
      <path d="M24 32 L30 38 L42 26" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-success" />
    </svg>
  );
}

export function GoalsIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <circle cx="32" cy="32" r="20" stroke="currentColor" strokeWidth="1.5" className="text-warning/50" />
      <circle cx="32" cy="32" r="12" stroke="currentColor" strokeWidth="1.5" className="text-warning/70" />
      <circle cx="32" cy="32" r="4" fill="currentColor" className="text-warning" />
      <path d="M32 12 V8 M32 56 V52 M12 32 H8 M56 32 H52" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-warning/40" />
    </svg>
  );
}

export function GraphIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <circle cx="20" cy="20" r="6" stroke="currentColor" strokeWidth="1.5" className="text-primary/60" />
      <circle cx="44" cy="16" r="6" stroke="currentColor" strokeWidth="1.5" className="text-info/60" />
      <circle cx="48" cy="44" r="6" stroke="currentColor" strokeWidth="1.5" className="text-success/60" />
      <circle cx="16" cy="48" r="6" stroke="currentColor" strokeWidth="1.5" className="text-warning/60" />
      <path d="M26 20 L38 18 M26 24 L42 40 M20 44 L42 44" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="text-border" />
    </svg>
  );
}

export function AIIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <rect x="16" y="20" width="32" height="28" rx="6" stroke="currentColor" strokeWidth="1.5" className="text-primary/60" />
      <circle cx="26" cy="34" r="3" fill="currentColor" className="text-primary" />
      <circle cx="38" cy="34" r="3" fill="currentColor" className="text-primary" />
      <path d="M28 42 Q32 46 36 42" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-primary/60" />
      <path d="M32 12 V20 M24 12 H40" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-primary/40" />
    </svg>
  );
}

export function ReviewIllustration({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden>
      <path
        d="M32 10 L34.5 22 H46 L36.5 29 L39.5 41 L32 34 L24.5 41 L27.5 29 L17 22 H29.5 Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className="text-warning/70"
      />
      <rect x="14" y="44" width="36" height="10" rx="3" stroke="currentColor" strokeWidth="1.5" className="text-primary/50" />
      <path d="M20 49 H28 M36 49 H44" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-foreground/40" />
    </svg>
  );
}
