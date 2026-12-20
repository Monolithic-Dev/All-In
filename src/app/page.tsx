"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, CheckCircle2, Lock, Plug, ShieldCheck, UtensilsCrossed } from "lucide-react";

const WORKFLOW = [
  ["01", "Bring the brief", "Start with the place, timing, and the kind of evening you want."],
  ["02", "Keep inputs private", "Everyone adds a budget and dietary needs without exposing their numbers."],
  ["03", "Choose with evidence", "The group reviews one dated plan, then decides together."],
] as const;

export default function LandingPage() {
  return (
    <main className="app-shell">
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="grid items-center gap-12 lg:grid-cols-[1.02fr_.98fr] lg:gap-16"
      >
        <div>
          <p className="eyebrow inline-flex items-center gap-2"><UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />AllIn for group dining</p>
          <h1 className="mt-6 max-w-2xl text-[clamp(2.9rem,5.6vw,5.2rem)] font-semibold leading-[0.98] tracking-[-0.075em] text-[var(--ink)]">A dinner plan everyone can live with.</h1>
          <p className="mt-6 max-w-xl text-[1.02rem] leading-8 text-[var(--muted)]">Keep the conversation simple. AllIn holds each person&apos;s constraints privately, checks the useful facts, and gives the group one plan to respond to.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/new" className="btn-primary px-5 py-3.5">Create an outing <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><Link href="/join" className="btn-secondary px-5 py-3.5">Join with invite</Link></div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs font-medium text-[var(--muted)]"><span className="inline-flex items-center gap-2"><Check className="h-4 w-4 text-[var(--success)]" aria-hidden="true" />No account needed to join</span><span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />No external writes</span><span className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />Zero Private Disclosure</span></div>
        </div>

        <article className="surface-teal relative overflow-hidden p-6 sm:p-8">
          <div className="relative">
            <div className="flex items-start justify-between gap-4 border-b border-white/20 pb-5"><div><p className="text-xs font-semibold text-white/70">Dinner brief</p><h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white">Friday team dinner</h2><p className="mt-1 text-sm text-white/65">Indiranagar · 6 people · 7:30 pm</p></div><span className="rounded-md bg-white/12 px-2.5 py-1 text-xs font-semibold text-white">In progress</span></div>
            <div className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--apricot)] text-xs font-bold text-[var(--ink)]"><Check className="h-4 w-4" aria-hidden="true" /></span><div><p className="text-sm font-semibold text-white">Private inputs collected</p><p className="mt-1 text-xs text-white/65">6 people · personal budgets stay separate</p></div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--apricot)] text-xs font-bold text-[var(--ink)]"><Check className="h-4 w-4" aria-hidden="true" /></span><div><p className="text-sm font-semibold text-white">Dining facts checked</p><p className="mt-1 text-xs text-white/65">Menu · fee · time · capacity</p></div>
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/45 bg-white/10 text-xs font-bold text-white">03</span><div><p className="text-sm font-semibold text-white">Group review is next</p><p className="mt-1 text-xs text-white/65">One revision for everyone to accept or decline</p></div>
            </div>
            <div className="mt-7 flex items-center justify-between border-t border-white/20 pt-4"><span className="text-xs font-semibold text-[var(--apricot)]">One decision, with room to say no</span><ArrowRight className="h-4 w-4 text-[var(--apricot)]" aria-hidden="true" /></div>
          </div>
        </article>
      </motion.section>

      <section className="section-rule mt-24 pt-8"><div className="grid gap-8 md:grid-cols-[.75fr_1.25fr] md:items-start"><div><p className="eyebrow">The useful difference</p><h2 className="mt-3 max-w-sm text-3xl font-semibold leading-tight tracking-[-0.06em] text-[var(--ink)]">The group sees the decision. Not everyone&apos;s private math.</h2></div><div className="grid gap-0 border-y border-[var(--line)] sm:grid-cols-3 sm:border-y-0">{WORKFLOW.map(([step, title, detail], index) => <div key={step} className={`py-5 ${index > 0 ? "border-t border-[var(--line)] sm:border-l sm:border-t-0 sm:pl-5" : "sm:pr-5"}`}><span className="font-mono text-xs font-semibold text-[var(--teal)]">{step}</span><h3 className="mt-3 text-sm font-semibold text-[var(--ink)]">{title}</h3><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{detail}</p></div>)}</div></div></section>

      <section className="section-rule mt-16 pt-8 sm:mt-20"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Built around a calm decision</p><h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">No feed. No pressure. Just a plan the table can agree on.</h2></div><Link href="/integrations" className="btn-ghost px-3 py-2 text-sm"><Plug className="h-4 w-4" aria-hidden="true" />See the evidence connection</Link></div></section>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)] sm:mt-20"><span className="inline-flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" aria-hidden="true" />Read-only evidence · private by design</span><div className="flex flex-wrap gap-5"><Link href="/dashboard" className="transition-colors hover:text-[var(--teal)]">Dashboard</Link><Link href="/integrations" className="transition-colors hover:text-[var(--teal)]">Swiggy MCP</Link><Link href="/profile" className="transition-colors hover:text-[var(--teal)]">Profile</Link></div></footer>
    </main>
  );
}
