/**
 * @file Zero-login outing creation page (`/new`).
 * Usage: Bootstraps a FIXTURE occasion via POST /api/v1/occasions and redirects to `/o/[id]`.
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NewOccasionPage() {
  const router = useRouter();
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /**
   * Submits the OpenAPI Create occasion payload and redirects to the new workspace.
   * Sends explicit adultConsent, approvedContext, FIXTURE mode, and offset startAt.
   */
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const response = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          areaLabel,
          targetSize,
          startAt,
          originalLabel: title,
          originalStart: startAt,
          approvedContext: true,
          adultConsent: true,
          mode: "FIXTURE",
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error?.message ?? "Could not create outing.");
      const occasionId = body.data?.occasionId ?? body.occasionId;
      router.push(`/o/${occasionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create outing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6 py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-amber-500">New outing · Fixture mode</p>
      <h1 className="mt-3 text-4xl font-bold text-zinc-900 dark:text-white">Start planning together.</h1>
      <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">Create a private workspace. Your group can join without creating an account.</p>
      <form onSubmit={submit} className="mt-8 flex flex-col gap-5 rounded-2xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-900">
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">{error}</p>}
        <label className="flex flex-col gap-2 text-sm font-medium">Outing name<input required value={title} onChange={(e) => setTitle(e.target.value)} className="rounded-lg border border-black/15 bg-transparent px-3 py-2 dark:border-white/15" /></label>
        <label className="flex flex-col gap-2 text-sm font-medium">Area<input required value={areaLabel} onChange={(e) => setAreaLabel(e.target.value)} className="rounded-lg border border-black/15 bg-transparent px-3 py-2 dark:border-white/15" /></label>
        <label className="flex flex-col gap-2 text-sm font-medium">Group size<input required type="number" min={2} max={12} value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} className="rounded-lg border border-black/15 bg-transparent px-3 py-2 dark:border-white/15" /></label>
        <button disabled={busy} className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-50">{busy ? "Creating…" : "Create private outing"}</button>
      </form>
    </main>
  );
}
