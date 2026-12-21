"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, RefreshCw, ShieldCheck } from "@/components/ProductIcon";
import { JourneyStateCard } from "@/components/JourneyStateCard";

export default function EvidencePage() {
  const { id } = useParams<{ id: string }>();
  const [status, setStatus] = useState("Loading evidence status…");
  const [csrf, setCsrf] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void Promise.all([
      fetch(`/api/v1/occasions/${id}/shared`).then((response) => response.json()),
      fetch(`/api/v1/occasions/${id}/me`).then((response) => response.json()),
    ]).then(([shared, me]) => {
      setStatus(shared.mode === "FIXTURE" ? "Illustrative demo evidence is available. No external writes are possible." : "Read-only provider evidence is available.");
      setCsrf(me.data?.csrf ?? me.csrf ?? null);
    });
  }, [id]);

  async function registerEvidence() {
    setBusy(true); setError(null);
    const response = await fetch(`/api/v1/occasions/${id}/evidence`, { method: "POST", headers: { "X-CSRF-Token": csrf ?? "" } });
    if (!response.ok) setError("Evidence registration failed. Refresh and try again.");
    else setStatus("Evidence registered. It is immutable and source-labelled.");
    setBusy(false);
  }

  async function simulatePriceChange() {
    setBusy(true); setError(null);
    const response = await fetch(`/api/v1/occasions/${id}/fixture-price`, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf ?? "" }, body: JSON.stringify({ venueId: "a", mealPaise: 29_900 }) });
    if (!response.ok) setError("Price-change simulation failed. It is only available in the local demo.");
    else setStatus("A replacement demo evidence batch was created. The current plan is stale and requires repair.");
    setBusy(false);
  }

  return (
    <JourneyStateCard title="Review evidence" eyebrow="Evidence · Source-labelled" back={`/o/${id}`}>
      <div className="grid gap-4 sm:grid-cols-[1.1fr_.9fr]">
        <div className="surface-muted p-5"><div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><CheckCircle2 className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />Evidence boundary</div><p aria-live="polite" className="mt-3 text-sm leading-6 text-[var(--muted)]">{status}</p></div>
        <div className="surface-muted p-5"><div className="flex items-center gap-2 text-sm font-semibold text-[var(--ink)]"><ShieldCheck className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />What this protects</div><p className="mt-3 text-sm leading-6 text-[var(--muted)]">A free slot is not a seating guarantee. Cost-for-two values remain estimates.</p></div>
      </div>
      {error && <p role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-[color-mix(in_srgb,var(--danger)_26%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</p>}
      {csrf && <div className="mt-7 flex flex-wrap gap-3 border-t border-[var(--line)] pt-6"><button type="button" onClick={() => void registerEvidence()} disabled={busy} className="btn-primary px-4 py-3"><CheckCircle2 className="h-4 w-4" aria-hidden="true" />Register evidence</button><button type="button" onClick={() => void simulatePriceChange()} disabled={busy} className="btn-secondary px-4 py-3"><RefreshCw className="h-4 w-4" aria-hidden="true" />Simulate evidence change</button></div>}
    </JourneyStateCard>
  );
}
