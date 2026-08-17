export function IconeOnibus({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3.5" y="3.5" width="17" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 9h16" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="7.5" cy="13.5" r="1.2" fill="currentColor" />
      <circle cx="16.5" cy="13.5" r="1.2" fill="currentColor" />
      <path d="M7 17.5v2M17 17.5v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconeMalha({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="5" cy="5" r="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="19" cy="5" r="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="5" cy="19" r="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="19" cy="19" r="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M6.4 6.4 10.6 10.6M17.6 6.4 13.4 10.6M6.4 17.6l4.2-4.2M17.6 17.6l-4.2-4.2" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function IconeChuva({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7 14a4 4 0 0 1 .5-7.96A5 5 0 0 1 17 6.5a3.75 3.75 0 0 1 .3 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M9 17.5 8 20.5M13 17.5l-1 3M17 17.5l-1 3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IconeRelogio({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeFluxo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M3 8h11a3.5 3.5 0 0 1 0 7H8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M10.5 12.5 8 15l2.5 2.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="19" cy="8" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function IconeCheque({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="m5 12.5 4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function IconeCruz({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7 7l10 10M17 7 7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
