/**
 * @file Zero-login outing creation page.
 * Usage: Bootstraps a FIXTURE occasion via POST /api/v1/occasions and redirects to `/o/[id]`.
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, LockKeyhole, Sparkles, Users } from "lucide-react";

export default function NewOccasionPage() {
  const router = useRouter();
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const response = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, areaLabel, targetSize, startAt, originalLabel: title, originalStart: startAt, approvedContext: true, adultConsent: true, mode: "FIXTURE" }),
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
    <main className="app-shell grid items-center gap-12 lg:grid-cols-[.8fr_1.2fr]">
      <motion.section initial={{ opacity: 0, x: -18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease: "easeOut" }}>
        <p className="eyebrow inline-flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" />New private outing</p>
        <h1 className="mt-5 max-w-lg text-5xl font-semibold leading-[1.02] tracking-[-0.06em] text-zinc-900 dark:text-white">Give the plan a place to begin.</h1>
        <p className="mt-6 max-w-md text-base leading-8 text-zinc-600 dark:text-zinc-400">Create a private workspace, invite your group, and let everyone bring their own constraints without turning dinner into a negotiation.</p>
        <div className="mt-8 space-y-3 text-sm text-zinc-600 dark:text-zinc-400">
          <div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-300/10 text-amber-400"><LockKeyhole className="h-4 w-4" /></span>Private inputs stay private</div>
          <div className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-300/10 text-emerald-300"><Users className="h-4 w-4" /></span>No account required for invitees</div>
        </div>
      </motion.section>

      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }} className="surface p-6 sm:p-8">
        <div className="mb-7 flex items-start justify-between gap-4 border-b border-black/10 pb-5 dark:border-white/10">
          <div><p className="text-sm font-semibold text-zinc-900 dark:text-white">Set the basics</p><p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">You can refine the details with your group later.</p></div>
          <span className="status-pill px-2.5 py-1">Fixture mode</span>
        </div>
        {error && <p role="alert" className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-600 dark:text-red-200">{error}</p>}
        <div className="space-y-5">
          <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">Outing name<span className="text-xs font-normal text-zinc-500">What are you planning?</span><input required value={title} onChange={(e) => setTitle(e.target.value)} className="field-control px-4 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">Area<span className="text-xs font-normal text-zinc-500">Where should the group meet?</span><input required value={areaLabel} onChange={(e) => setAreaLabel(e.target.value)} className="field-control px-4 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-sm font-semibold text-zinc-800 dark:text-zinc-200">Group size<span className="text-xs font-normal text-zinc-500">Include yourself (2–12 people)</span><input required type="number" min={2} max={12} value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} className="field-control px-4 py-3 text-sm" /></label>
        </div>
        <button disabled={busy} className="btn-primary mt-7 w-full px-4 py-3.5 text-sm">{busy ? "Creating…" : "Create private outing"}<ArrowRight className="h-4 w-4" /></button>
        <p className="mt-4 text-center text-[11px] leading-5 text-zinc-500">Synthetic evidence only. AllIn will never make an external booking from this workspace.</p>
      </motion.form>
    </main>
  );
}
