/**
 * @file Persistent accessible mode banner clarifying FIXTURE vs LIVE READ-ONLY operation.
 * Usage: Render at the top of occasion screens so no synthetic data is mistaken for a real booking.
 */

export interface ModeBannerProps {
  mode?: "FIXTURE" | "LIVE_READ_ONLY";
  rev?: number | null;
}

/**
 * Renders a high-contrast status banner disclosing data mode and optional revision.
 */
export function ModeBanner({ mode = "FIXTURE", rev = null }: ModeBannerProps) {
  const isFixture = mode === "FIXTURE";
  return (
    <div
      role="status"
      aria-live="polite"
      className={
        isFixture
          ? "flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-300"
          : "flex items-center justify-between rounded-xl border border-teal-500/30 bg-teal-500/10 px-4 py-2 text-xs font-medium text-teal-300"
      }
    >
      <span>
        {isFixture
          ? "FIXTURE MODE — Synthetic evidence only. No external writes or real bookings."
          : "LIVE READ-ONLY — Discovery only. No external bookings or payments."}
      </span>
      {rev !== null && <span className="tabular-nums">Rev {rev}</span>}
    </div>
  );
}
