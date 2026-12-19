"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { JourneyStateCard } from "@/components/JourneyStateCard";
export default function EvidencePage() {
  const { id } = useParams<{ id: string }>();
  const [status, setStatus] = useState("Loading evidence status…");
  const [csrf, setCsrf] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    void Promise.all([
      fetch(`/api/v1/occasions/${id}/shared`).then((r) => r.json()),
      fetch(`/api/v1/occasions/${id}/me`).then((r) => r.json()),
    ]).then(([shared, me]) => {
      setStatus(shared.mode === "FIXTURE" ? "Synthetic fixture evidence is available. No external writes are possible." : "Read-only provider evidence is available.");
      setCsrf(me.data?.csrf ?? me.csrf ?? null);
    });
  }, [id]);
  async function registerEvidence() {
    setBusy(true); setError(null);
    const response = await fetch(`/api/v1/occasions/${id}/evidence`, { method: "POST", headers: { "X-CSRF-Token": csrf ?? "" } });
    if (!response.ok) setError("Evidence registration failed. Refresh and try again.");
    else setStatus("Fixture evidence registered. It is immutable and source-labelled.");
    setBusy(false);
  }
  async function simulatePriceChange() {
    setBusy(true); setError(null);
    const response = await fetch(`/api/v1/occasions/${id}/fixture-price`, { method: "POST", headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf ?? "" }, body: JSON.stringify({ venueId: "a", mealPaise: 29_900 }) });
    if (!response.ok) setError("Price-change simulation failed. It is only available in fixture mode.");
    else setStatus("A replacement fixture batch was created. The current plan is stale and requires repair.");
    setBusy(false);
  }
  return <JourneyStateCard title="Review evidence" eyebrow="Evidence · Source-labelled" back={`/o/${id}`}>
    <p aria-live="polite">{status}</p>
    <p className="mt-4">A free inventory slot does not confirm group seating capacity. Rough cost-for-two values are estimates, not guaranteed prices.</p>
    {error && <p role="alert" className="mt-4 text-red-700 dark:text-red-300">{error}</p>}
    {csrf && <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => void registerEvidence()} disabled={busy} className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-50">Register fixture evidence</button><button type="button" onClick={() => void simulatePriceChange()} disabled={busy} className="rounded-lg border border-amber-500/40 px-4 py-3 font-semibold text-amber-700 dark:text-amber-300 disabled:opacity-50">Simulate price change</button></div>}
  </JourneyStateCard>;
}
