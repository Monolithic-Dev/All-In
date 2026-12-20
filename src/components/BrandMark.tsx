interface BrandMarkProps {
  size?: "sm" | "lg";
}

/** AllIn mark: two arcs meeting around a shared centre point. */
export function BrandMark({ size = "sm" }: BrandMarkProps) {
  const dimension = size === "lg" ? 48 : 36;
  return (
    <svg width={dimension} height={dimension} viewBox="0 0 48 48" role="img" aria-label="AllIn">
      <defs>
        <linearGradient id="allin-mark-gradient" x1="6" y1="5" x2="42" y2="43" gradientUnits="userSpaceOnUse">
          <stop stopColor="#211633" />
          <stop offset="1" stopColor="#0E6B66" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="15" fill="url(#allin-mark-gradient)" />
      <path d="M12 31.5c2.6-6.7 6.6-10.1 12-10.1s9.4 3.4 12 10.1" fill="none" stroke="#F7F2E9" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M15.5 15.5h17" fill="none" stroke="#EFA64D" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="24" cy="21.4" r="2.7" fill="#F7F2E9" />
      <circle cx="15.5" cy="15.5" r="2.2" fill="#EFA64D" />
    </svg>
  );
}
