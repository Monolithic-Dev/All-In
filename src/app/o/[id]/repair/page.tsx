"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { getCsrfHeaders } from "@/shared/api/client";

export default function RepairPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [rev, setRev] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setError(null);
    try {
      const response = await fetch(`/api/v1/occasions/${id}/repair`, { method: "POST", headers: { "Content-Type": "application/json", ...getCsrfHeaders() }, body: JSON.stringify({ expectedRev: Number(rev) }) });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Repair could not start.");
      router.push(`/o/${id}`);
    } catch (err) { setError(err instanceof Error ? err.message : "Repair could not start."); } finally { setBusy(false); }
  }
  return <main className="mx-auto max-w-xl px-6 py-12"><Link href={`/o/${id}`} className="text-sm text-amber-600">← Back to outing</Link><section className="mt-8 rounded-2xl border border-amber-500/30 bg-amber-50 p-6 dark:bg-amber-950/20"><p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700 dark:text-amber-300">Recovery · Fixture mode</p><h1 className="mt-3 text-3xl font-bold text-zinc-900 dark:text-white">Repair a superseded plan</h1><p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Changed evidence or a declined proposal requires a fresh revision and new consent. No previous approval is carried forward.</p><form onSubmit={submit} className="mt-6 flex flex-col gap-4">{error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}<label className="flex flex-col gap-2 text-sm font-medium">Current revision<input required type="number" min={1} value={rev} onChange={(e) => setRev(e.target.value)} className="rounded-lg border border-black/15 bg-transparent px-3 py-2 dark:border-white/15" /></label><button disabled={busy} className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-50">{busy ? "Starting repair…" : "Start fresh planning revision"}</button></form></section></main>;
}
