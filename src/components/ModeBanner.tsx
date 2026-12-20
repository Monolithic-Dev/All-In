/**
 * Reusable provenance disclosure for screens that explicitly need a mode label.
 * Internal runtime enum names never belong in the guest-facing experience.
 */
export interface ModeBannerProps {
  mode?: "FIXTURE" | "LIVE_READ_ONLY";
  rev?: number | null;
}

export function ModeBanner({ mode = "FIXTURE", rev = null }: ModeBannerProps) {
  const isFixture = mode === "FIXTURE";
  return (
    <div
      role="status"
      className="surface-muted flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-[var(--muted)]"
    >
      <span>{isFixture ? "Illustrative demo data · not live restaurant information · no external writes." : "Read-only discovery · no external bookings or payments."}</span>
      {rev !== null && <span className="font-mono text-[10px] text-[var(--muted)]">Revision {rev}</span>}
    </div>
  );
}
