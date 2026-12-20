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
  PASS: "border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_9%,var(--surface))] text-[var(--success)]",
  FAIL: "border-[color-mix(in_srgb,var(--danger)_30%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)]",
  UNKNOWN: "border-[color-mix(in_srgb,var(--apricot)_30%,var(--line))] bg-[var(--apricot-soft)] text-[var(--ink)]",
  FIXTURE: "border-[color-mix(in_srgb,var(--apricot)_30%,var(--line))] bg-[var(--apricot-soft)] text-[var(--ink)]",
  SIMULATED: "border-[color-mix(in_srgb,var(--teal)_30%,var(--line))] bg-[color-mix(in_srgb,var(--teal)_8%,var(--surface))] text-[var(--teal)]",
  STALE: "border-[color-mix(in_srgb,var(--danger)_30%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] text-[var(--danger)]",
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
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${VARIANT_STYLES[variant]}`}
    >
      {label ?? variant}
    </span>
  );
}
