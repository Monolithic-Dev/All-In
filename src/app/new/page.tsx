/**
 * Zero-login outing creation page.
 */
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, Check, LockKeyhole, Sparkles, Users } from "lucide-react";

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
      router.push(`/o/${body.data?.occasionId ?? body.occasionId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create outing.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell grid items-center gap-12 lg:grid-cols-[.88fr_1.12fr] lg:gap-20">
      <motion.section initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}>
        <p className="eyebrow inline-flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />New private outing</p>
        <h1 className="mt-5 max-w-lg text-[clamp(3rem,7vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.08em] text-[var(--ink)]">Start planning together.</h1>
        <p className="mt-6 max-w-md text-base leading-8 text-[var(--muted)]">Create a quiet workspace, invite your group, and let everyone bring their own constraints without turning dinner into a negotiation.</p>
        <div className="mt-9 space-y-4 text-sm text-[var(--muted)]">
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--apricot-soft)] text-[var(--teal)]"><LockKeyhole className="h-4 w-4" aria-hidden="true" /></span><span><strong className="font-semibold text-[var(--ink)]">Private inputs stay private</strong><br /><span className="text-xs">Your budget never becomes a group statistic.</span></span></div>
          <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--teal)_10%,var(--surface))] text-[var(--teal)]"><Users className="h-4 w-4" aria-hidden="true" /></span><span><strong className="font-semibold text-[var(--ink)]">Invitees can join without an account</strong><br /><span className="text-xs">The invite is enough to enter the workspace.</span></span></div>
        </div>
      </motion.section>

      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.48, delay: 0.06, ease: [0.22, 1, 0.36, 1] }} className="surface p-6 sm:p-9">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-6">
          <div><p className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">Set the basics</p><p className="mt-1 text-sm text-[var(--muted)]">You can refine the details with your group later.</p></div>
          <span className="status-pill px-2.5 py-1">Fixture mode</span>
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p>}
        <div className="mt-7 space-y-5">
          <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">Outing name<span className="text-xs font-normal text-[var(--muted)]">What are you planning?</span><input required value={title} onChange={(e) => setTitle(e.target.value)} className="field-control px-4 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">Area<span className="text-xs font-normal text-[var(--muted)]">Where should the group meet?</span><input required value={areaLabel} onChange={(e) => setAreaLabel(e.target.value)} className="field-control px-4 py-3 text-sm" /></label>
          <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">Group size<span className="text-xs font-normal text-[var(--muted)]">Include yourself (2–12 people)</span><input required type="number" min={2} max={12} value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} className="field-control px-4 py-3 text-sm" /></label>
        </div>
        <button disabled={busy} className="btn-primary mt-8 w-full px-4 py-3.5">{busy ? "Creating…" : "Create private outing"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
        <div className="mt-5 flex items-start gap-2 border-t border-[var(--line)] pt-4 text-[11px] leading-5 text-[var(--muted)]"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--teal)]" aria-hidden="true" />Synthetic evidence only. AllIn will never make an external booking from this workspace.</div>
      </motion.form>
    </main>
  );
}
