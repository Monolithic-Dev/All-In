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
          ? "flex items-center justify-between rounded-xl border border-[color-mix(in_srgb,var(--apricot)_45%,var(--line))] bg-[var(--apricot-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]"
          : "flex items-center justify-between rounded-xl border border-[color-mix(in_srgb,var(--teal)_30%,var(--line))] bg-[color-mix(in_srgb,var(--teal)_9%,var(--surface))] px-4 py-2.5 text-xs font-semibold text-[var(--teal)]"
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
