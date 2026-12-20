/**
 * @file Compact status badge for solver truth states, data provenance, and receipt markers.
 * Usage: Render alongside evidence facts, candidate cards, and simulated receipt summaries.
 */

export type EvidenceBadgeVariant =
  | "PASS"
  | "FAIL"
  | "UNKNOWN"
  | "FIXTURE"
  | "SIMULATED"
  | "STALE";

const VARIANT_STYLES: Record<EvidenceBadgeVariant, string> = {
  PASS: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
  FAIL: "border-rose-500/30 bg-rose-500/10 text-rose-300",
  UNKNOWN: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  FIXTURE: "border-amber-500/30 bg-amber-500/10 text-amber-300",
  SIMULATED: "border-teal-500/30 bg-teal-500/10 text-teal-300",
  STALE: "border-orange-500/30 bg-orange-500/10 text-orange-300",
};

export interface EvidenceBadgeProps {
  variant: EvidenceBadgeVariant;
  label?: string;
}

/**
 * Renders a concise semantic badge without exposing any private member data.
 */
export function EvidenceBadge({ variant, label }: EvidenceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase ${VARIANT_STYLES[variant]}`}
    >
      {label ?? variant}
    </span>
  );
}
