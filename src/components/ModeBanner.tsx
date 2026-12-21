/**
 * Reusable provenance disclosure for screens that explicitly need a mode label.
 * Internal runtime enum names never belong in the guest-facing experience.
 */
import { Database, ShieldCheck } from "@/components/ProductIcon";

export interface ModeBannerProps {
  mode?: "FIXTURE" | "LIVE_READ_ONLY";
  rev?: number | null;
}

export function ModeBanner({ mode = "FIXTURE", rev = null }: ModeBannerProps) {
  const isFixture = mode === "FIXTURE";
  return (
    <div
      role="status"
      className="provenance-banner flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-[var(--muted)]"
    >
      <span className="flex min-w-0 items-center gap-2">
        {isFixture ? (
          <Database size={16} weight="duotone" className="shrink-0 text-[var(--coral)]" aria-hidden="true" />
        ) : (
          <ShieldCheck size={16} weight="duotone" className="shrink-0 text-[var(--success)]" aria-hidden="true" />
        )}
        <span>{isFixture ? "Illustrative demo data · not live restaurant information · no external writes." : "Read-only discovery · no external bookings or payments."}</span>
      </span>
      {rev !== null && <span className="provenance-banner__revision font-mono text-[10px] text-[var(--muted)]">Revision {rev}</span>}
    </div>
  );
}
