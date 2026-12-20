/**
 * Dashboard for starting an outing or redeeming an invite token.
 */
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
      <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mb-10 flex flex-wrap items-end justify-between gap-5">
        <div><p className="eyebrow">Your planning space</p><h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">Make a plan everyone can say yes to.</h1><p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">Start an outing from a rough idea, or step into a plan someone has already shared with you.</p><div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--muted)]"><span><b className="mr-1 text-[var(--teal)]">01</b> Describe the evening</span><span><b className="mr-1 text-[var(--teal)]">02</b> Invite your people</span><span><b className="mr-1 text-[var(--teal)]">03</b> Find a shared yes</span></div></div>
      </motion.header>

      {error && <div role="alert" className="mb-6 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, delay: 0.04 }} className="surface mb-8 border-l-4 border-l-[var(--apricot)] p-6 sm:p-8">
        <div className="flex items-start gap-3"><PenLine className="mt-0.5 h-4 w-4 text-[var(--apricot)]" aria-hidden="true" /><div><p className="text-sm font-semibold text-[var(--ink)]">Start from a rough brief</p><p className="mt-2 max-w-lg text-sm leading-6 text-[var(--muted)]">Describe the outing in your own words. We’ll turn it into an editable draft before anything is created.</p></div></div>
        <form onSubmit={handleDraft} className="mt-6 flex flex-col gap-3 sm:flex-row"><label htmlFor="outing-brief" className="sr-only">Describe the outing</label><input id="outing-brief" type="text" value={brief} onChange={(event) => setBrief(event.target.value)} placeholder="Team lunch for 5 in Koramangala under ₹500 veg" className="field-control flex-1 px-4 py-3 text-sm" /><button type="submit" disabled={busy} className="btn-primary px-5 py-3">{busy ? "Drafting…" : "Draft the details"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button></form>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[1.08fr_.92fr]">
        <motion.form initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }} onSubmit={handleCreate} className="surface p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5"><div><div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]"><Plus className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Create an outing</div><p className="mt-1 text-xs text-[var(--muted)]">You can invite the group after this first step.</p></div><span className="rounded-full bg-[var(--apricot-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--teal)]">Host</span></div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2"><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Outing name<span className="font-normal text-[var(--muted)]">What are you planning?</span><input type="text" required value={title} onChange={(event) => setTitle(event.target.value)} className="field-control px-3.5 py-3 text-sm" /></label><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Area<span className="font-normal text-[var(--muted)]">Where should the group meet?</span><span className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="text" required value={areaLabel} onChange={(event) => setAreaLabel(event.target.value)} className="field-control py-3 pl-9 pr-3.5 text-sm" /></span></label><label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Group size<span className="font-normal text-[var(--muted)]">Include yourself (2–12)</span><span className="relative"><Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="number" min={2} max={12} required value={targetSize} onChange={(event) => setTargetSize(Number(event.target.value))} className="field-control py-3 pl-9 pr-3.5 text-sm" /></span></label></div>
          <button type="submit" disabled={busy} className="btn-primary mt-7 w-full px-4 py-3.5">{busy ? "Creating…" : "Create private outing"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button><p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">Private inputs remain private. Synthetic evidence only in fixture mode.</p>
        </motion.form>

        <motion.form initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.12 }} onSubmit={handleRedeem} className="surface flex flex-col p-6 sm:p-8"><div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5"><div><div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]"><Ticket className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Join an outing</div><p className="mt-1 text-xs text-[var(--muted)]">Use the one-time invite your host shared.</p></div><span className="rounded-full bg-[color-mix(in_srgb,var(--teal)_10%,var(--surface))] px-2.5 py-1 text-[10px] font-bold text-[var(--teal)]">Guest</span></div><label className="mt-6 flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Invite token<span className="font-normal text-[var(--muted)]">Paste the token exactly as it appears.</span><input type="text" required value={inviteToken} onChange={(event) => setInviteToken(event.target.value)} placeholder="Paste invite token" className="field-control px-3.5 py-3 text-sm" /></label><div className="mt-auto pt-7"><button type="submit" disabled={busy} className="btn-secondary w-full px-4 py-3.5">{busy ? "Joining…" : "Join privately"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button><p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">Your private constraints stay visible only to you.</p></div></motion.form>
      </div>

      <section className="section-rule mt-14 pt-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Session privacy</p><h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">A focused workspace, not a social feed.</h2></div><p className="max-w-md text-sm leading-6 text-[var(--muted)]">AllIn keeps the group decision visible and the personal details separate. You can leave or close the session at any time.</p></div></section>
    </main>
  );
}
