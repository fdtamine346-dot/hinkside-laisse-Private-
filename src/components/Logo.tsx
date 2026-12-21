export function LogoMark({ size = 32 }: { size?: number }) {
  // T stylisé dont la barre verticale devient une flèche montante : "penser plus loin".
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#090E16" />
      <path d="M9 11.5h22" stroke="#45EFB0" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M20 31V17" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
      <path d="M26.5 22.5 31 18l-4.5-4.5" stroke="#45EFB0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity=".9" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="hidden min-[380px]:inline font-display text-[1.15rem] font-bold tracking-tight">
        Think<span className="text-brand-deep">Side</span>
      </span>
    </span>
  );
}
