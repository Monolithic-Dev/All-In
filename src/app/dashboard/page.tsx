"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, MapPin, PenLine, Plus, Ticket, Users } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/apiClient";

export default function DashboardPage() {
  const router = useRouter();
  const [brief, setBrief] = useState("Team dinner for 4 in Indiranagar under ₹600 veg");
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleDraft(event: React.FormEvent) {
    event.preventDefault(); setError(null); setBusy(true);
    try {
      const { data } = await apiRequest<{ title: string; areaLabel: string; targetSize: number }>("/api/v1/ai/parse-outing", { method: "POST", body: { prompt: brief } });
      setTitle(data.title); setAreaLabel(data.areaLabel); setTargetSize(data.targetSize);
    } catch (reason) { setError(reason instanceof ApiClientError ? reason.message : "Could not turn that into a draft."); } finally { setBusy(false); }
  }

  async function handleCreate(event: React.FormEvent) {
    event.preventDefault(); setError(null); setBusy(true);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const response = await fetch("/api/v1/occasions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, areaLabel, targetSize, startAt, originalLabel: title, originalStart: startAt, approvedContext: true, adultConsent: true, mode: "FIXTURE" }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error?.message ?? "Failed to create occasion."); return; }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } finally { setBusy(false); }
  }

  async function handleRedeem(event: React.FormEvent) {
    event.preventDefault(); setError(null); setBusy(true);
    try {
      const response = await fetch("/api/v1/invites/redeem", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: inviteToken, adultConsent: true }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error?.message ?? "Failed to redeem invite."); return; }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } finally { setBusy(false); }
  }

  return (
    <main className="app-shell max-w-6xl">
      <motion.header initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="border-b border-[var(--line)] pb-8"><p className="eyebrow">Your planning desk</p><h1 className="mt-3 max-w-2xl text-4xl font-semibold leading-[1.02] tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">Make the next group plan easier.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">Start a new outing or join one that is already in motion. Personal constraints stay with the person who entered them.</p></motion.header>

      {error && <div role="alert" className="mt-6 rounded-lg border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.22fr_.78fr]">
        <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.04 }} onSubmit={handleCreate} className="surface p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5"><div><div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]"><Plus className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Create an outing</div><p className="mt-1 text-xs text-[var(--muted)]">A few basics are enough to invite the group.</p></div><span className="rounded-md bg-[var(--apricot-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--ink)]">Host</span></div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Outing name<span className="font-normal text-[var(--muted)]">What are you planning?</span><input type="text" required value={title} onChange={(event) => setTitle(event.target.value)} className="field-control px-3.5 py-3 text-sm" /></label><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Area<span className="font-normal text-[var(--muted)]">Where should the group meet?</span><span className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="text" required value={areaLabel} onChange={(event) => setAreaLabel(event.target.value)} className="field-control py-3 pl-9 pr-3.5 text-sm" /></span></label><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Group size<span className="font-normal text-[var(--muted)]">Include yourself (2–12)</span><span className="relative"><Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="number" min={2} max={12} required value={targetSize} onChange={(event) => setTargetSize(Number(event.target.value))} className="field-control py-3 pl-9 pr-3.5 text-sm" /></span></label></div>
          <button type="submit" disabled={busy} className="btn-primary mt-7 w-full px-4 py-3.5">{busy ? "Creating…" : "Create private outing"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button><p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">Private inputs remain private. No booking or payment is made here.</p>
        </motion.form>

        <div className="space-y-6">
          <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }} onSubmit={handleRedeem} className="surface p-6 sm:p-8"><div className="flex items-start gap-3 border-b border-[var(--line)] pb-5"><Ticket className="mt-0.5 h-5 w-5 text-[var(--teal)]" aria-hidden="true" /><div><p className="text-base font-semibold text-[var(--ink)]">Join an outing</p><p className="mt-1 text-xs text-[var(--muted)]">Paste the one-time invite from your host.</p></div></div><label className="mt-6 flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Invite token<input type="text" required value={inviteToken} onChange={(event) => setInviteToken(event.target.value)} placeholder="Paste invite token" className="field-control px-3.5 py-3 text-sm" /></label><button type="submit" disabled={busy} className="btn-secondary mt-6 w-full px-4 py-3.5">{busy ? "Joining…" : "Join privately"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button></motion.form>
          <motion.form initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.16 }} onSubmit={handleDraft} className="surface-muted p-6"><div className="flex items-start gap-3"><PenLine className="mt-0.5 h-4 w-4 text-[var(--apricot)]" aria-hidden="true" /><div><p className="text-sm font-semibold text-[var(--ink)]">Optional quick draft</p><p className="mt-1 text-xs leading-5 text-[var(--muted)]">Describe the evening and we&apos;ll prefill the form above. You stay in control before anything is created.</p></div></div><label htmlFor="outing-brief" className="sr-only">Describe the outing</label><input id="outing-brief" type="text" value={brief} onChange={(event) => setBrief(event.target.value)} className="field-control mt-5 px-3.5 py-3 text-sm" /><button type="submit" disabled={busy} className="btn-ghost mt-3 px-0 py-1 text-xs text-[var(--teal)]">{busy ? "Drafting…" : "Draft the details"}<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></button></motion.form>
        </div>
      </div>

      <section className="section-rule mt-14 grid gap-6 pt-8 sm:grid-cols-3"><div><p className="font-mono text-xs font-semibold text-[var(--teal)]">01</p><p className="mt-3 text-sm font-semibold text-[var(--ink)]">Set the scene</p><p className="mt-1 text-sm leading-6 text-[var(--muted)]">Name the outing and the area.</p></div><div><p className="font-mono text-xs font-semibold text-[var(--teal)]">02</p><p className="mt-3 text-sm font-semibold text-[var(--ink)]">Invite the table</p><p className="mt-1 text-sm leading-6 text-[var(--muted)]">Everyone joins with a one-time token.</p></div><div><p className="font-mono text-xs font-semibold text-[var(--teal)]">03</p><p className="mt-3 text-sm font-semibold text-[var(--ink)]">Find the shared yes</p><p className="mt-1 text-sm leading-6 text-[var(--muted)]">Compare one revision without exposing private math.</p></div></section>
    </main>
  );
}
