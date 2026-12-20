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
  const [aiPrompt, setAiPrompt] = useState("Team dinner for 4 in Indiranagar under ₹600 veg");
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { data } = await apiRequest<{ title: string; areaLabel: string; targetSize: number; engine?: string }>(
        "/api/v1/ai/parse-outing",
        { method: "POST", body: { prompt: aiPrompt } },
      );
      setTitle(data.title);
      setAreaLabel(data.areaLabel);
      setTargetSize(data.targetSize);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Could not turn that into a draft.");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const res = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, areaLabel, targetSize, startAt, originalLabel: title, originalStart: startAt, approvedContext: true, adultConsent: true, mode: "FIXTURE" }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Failed to create occasion.");
        return;
      }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } finally {
      setBusy(false);
    }
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/v1/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: inviteToken, adultConsent: true }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Failed to redeem invite.");
        return;
      }
      router.push(`/o/${payload.data?.occasionId ?? payload.occasionId}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell max-w-6xl">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-10 flex flex-wrap items-end justify-between gap-5"
      >
        <div>
          <p className="eyebrow">Your planning space</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-semibold tracking-[-0.07em] text-[var(--ink)] sm:text-5xl">Make a plan everyone can say yes to.</h1>
          <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--muted)] sm:text-base">Start an outing from a rough idea, or step into a plan someone has already shared with you.</p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-[var(--muted)]">
            <span><b className="mr-1 text-[var(--teal)]">01</b> Describe the evening</span>
            <span><b className="mr-1 text-[var(--teal)]">02</b> Invite your people</span>
            <span><b className="mr-1 text-[var(--teal)]">03</b> Find a shared yes</span>
          </div>
        </div>
        <span className="status-pill px-3 py-1.5">Fixture mode · no external writes</span>
      </motion.div>

      {error && <div role="alert" className="mb-6 rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</div>}

      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.05 }}
        className="surface-teal mb-8 p-6 sm:p-8"
      >
          <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-white"><PenLine className="h-4 w-4 text-[var(--apricot)]" aria-hidden="true" />Start with a sentence</div>
            <p className="mt-2 max-w-lg text-sm leading-6 text-white/70">Describe the outing in your own words. We&apos;ll turn it into a draft you can edit before anything is created.</p>
          </div>
        </div>
        <form onSubmit={handleAiParse} className="mt-6 flex flex-col gap-3 sm:flex-row">
          <input type="text" value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="Team lunch for 5 in Koramangala under ₹500 veg" className="field-control flex-1 border-white/20 bg-white/10 px-4 py-3 text-sm text-white placeholder:text-white/50" />
          <button type="submit" disabled={busy} className="btn-secondary border-transparent bg-[var(--apricot)] px-5 py-3 text-[var(--ink)] hover:bg-[#f7c58e]">{busy ? "Drafting…" : "Draft the details"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
        </form>
      </motion.section>

      <div className="grid gap-6 lg:grid-cols-[1.08fr_.92fr]">
        <motion.form initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4 }} onSubmit={handleCreate} className="surface p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5">
            <div><div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]"><Plus className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Create an outing</div><p className="mt-1 text-xs text-[var(--muted)]">You can invite the group after this first step.</p></div>
            <span className="rounded-full bg-[var(--apricot-soft)] px-2.5 py-1 text-[10px] font-bold text-[var(--teal)]">Host</span>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Outing name<span className="font-normal text-[var(--muted)]">What are you planning?</span><input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="field-control px-3.5 py-3 text-sm" /></label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)] sm:col-span-2">Area<span className="font-normal text-[var(--muted)]">Where should the group meet?</span><span className="relative"><MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="text" required value={areaLabel} onChange={(e) => setAreaLabel(e.target.value)} className="field-control pl-9 pr-3.5 py-3 text-sm" /></span></label>
            <label className="flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Group size<span className="font-normal text-[var(--muted)]">Include yourself (2–12)</span><span className="relative"><Users className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" aria-hidden="true" /><input type="number" min={2} max={12} required value={targetSize} onChange={(e) => setTargetSize(Number(e.target.value))} className="field-control pl-9 pr-3.5 py-3 text-sm" /></span></label>
          </div>
          <button type="submit" disabled={busy} className="btn-primary mt-7 w-full px-4 py-3.5">{busy ? "Creating…" : "Create private outing"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          <p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">Private inputs remain private. Synthetic evidence only in fixture mode.</p>
        </motion.form>

        <motion.form initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.4, delay: 0.06 }} onSubmit={handleRedeem} className="surface flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] pb-5"><div><div className="flex items-center gap-2 text-base font-semibold text-[var(--ink)]"><Ticket className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Join an outing</div><p className="mt-1 text-xs text-[var(--muted)]">Use the one-time invite your host shared.</p></div><span className="rounded-full bg-[color-mix(in_srgb,var(--teal)_10%,var(--surface))] px-2.5 py-1 text-[10px] font-bold text-[var(--teal)]">Guest</span></div>
          <label className="mt-6 flex flex-col gap-2 text-xs font-semibold text-[var(--ink)]">Invite token<span className="font-normal text-[var(--muted)]">Paste the token exactly as it appears.</span><input type="text" required value={inviteToken} onChange={(e) => setInviteToken(e.target.value)} placeholder="Paste invite token" className="field-control px-3.5 py-3 text-sm" /></label>
          <div className="mt-auto pt-7"><button type="submit" disabled={busy} className="btn-secondary w-full px-4 py-3.5">{busy ? "Joining…" : "Join privately"}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button><p className="mt-4 text-center text-[11px] leading-5 text-[var(--muted)]">Your private constraints stay visible only to you.</p></div>
        </motion.form>
      </div>

      <section className="section-rule mt-14 pt-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><p className="eyebrow">Session privacy</p><h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">A focused workspace, not a social feed.</h2></div><p className="max-w-md text-sm leading-6 text-[var(--muted)]">AllIn keeps the group decision visible and the personal details separate. You can leave or close the session at any time.</p></div></section>
    </main>
  );
}
