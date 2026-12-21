"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check, CheckCircle2, Database, LockKey, Plug, ShieldCheck, Sparkle, Utensils } from "@/components/ProductIcon";
import { PlanningCanvas } from "@/components/PlanningCanvas";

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
          <p className="eyebrow inline-flex items-center gap-2"><Utensils size={16} weight="duotone" aria-hidden="true" />Private group planning</p>
          <h1 className="mt-6 max-w-2xl text-[clamp(2.9rem,5.6vw,5.2rem)] font-semibold leading-[0.98] tracking-[-0.075em] text-[var(--ink)]">Keep the plan. Include everyone.</h1>
          <p className="mt-6 max-w-xl text-[1.02rem] leading-8 text-[var(--muted)]">AllIn keeps each person&apos;s limits private, checks the facts the group needs, and gives everyone one clear plan to accept or decline.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3"><Link href="/new" className="btn-primary px-5 py-3.5">Create an outing <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link><Link href="/join" className="btn-secondary px-5 py-3.5">Join with invite</Link></div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs font-medium text-[var(--muted)]"><span className="inline-flex items-center gap-2"><Check size={16} weight="bold" className="text-[var(--success)]" aria-hidden="true" />Join without an account</span><span className="inline-flex items-center gap-2"><ShieldCheck size={16} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />Read-only evidence</span><span className="inline-flex items-center gap-2"><LockKey size={16} weight="duotone" className="text-[var(--teal)]" aria-hidden="true" />Private constraints</span></div>
          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-3">
            <div className="hero-signal flex items-center gap-3 p-3"><span className="hero-signal__icon"><LockKey size={16} weight="duotone" aria-hidden="true" /></span><span><strong className="block text-xs font-bold text-[var(--ink)]">Private by design</strong><span className="mt-0.5 block text-[11px] text-[var(--muted)]">Your limits stay yours.</span></span></div>
            <div className="hero-signal flex items-center gap-3 p-3"><span className="hero-signal__icon"><Database size={16} weight="duotone" aria-hidden="true" /></span><span><strong className="block text-xs font-bold text-[var(--ink)]">Evidence first</strong><span className="mt-0.5 block text-[11px] text-[var(--muted)]">Facts before decisions.</span></span></div>
            <div className="hero-signal flex items-center gap-3 p-3"><span className="hero-signal__icon"><Sparkle size={16} weight="duotone" aria-hidden="true" /></span><span><strong className="block text-xs font-bold text-[var(--ink)]">One clear plan</strong><span className="mt-0.5 block text-[11px] text-[var(--muted)]">No spreadsheet sprawl.</span></span></div>
          </div>
        </div>

        <PlanningCanvas />
      </motion.section>

      <motion.section className="section-rule mt-24 pt-8" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.28 }} transition={{ duration: 0.5 }}><div className="grid gap-8 md:grid-cols-[.75fr_1.25fr] md:items-start"><div><p className="eyebrow">The private loop</p><h2 className="mt-3 max-w-sm text-3xl font-semibold leading-tight tracking-[-0.06em] text-[var(--ink)]">A shared decision without a shared spreadsheet of everyone&apos;s limits.</h2></div><div className="grid gap-0 border-y border-[var(--line)] sm:grid-cols-3 sm:border-y-0">{WORKFLOW.map(([step, title, detail], index) => <motion.div key={step} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.35, delay: index * 0.07 }} className={`py-5 ${index > 0 ? "border-t border-[var(--line)] sm:border-l sm:border-t-0 sm:pl-5" : "sm:pr-5"}`}><span className="font-mono text-xs font-semibold text-[var(--teal)]">{step}</span><h3 className="mt-3 text-sm font-semibold text-[var(--ink)]">{title}</h3><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{detail}</p></motion.div>)}</div></div></motion.section>

      <motion.section className="section-rule mt-16 pt-8 sm:mt-20" initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.5 }}><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Built for the moment before booking</p><h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">One clear plan. No pressure to say yes.</h2></div><Link href="/integrations" className="btn-ghost px-3 py-2 text-sm"><Plug className="h-4 w-4" aria-hidden="true" />See the evidence connection</Link></div></motion.section>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)] sm:mt-20"><span className="inline-flex items-center gap-2"><CheckCircle2 size={16} weight="duotone" className="text-[var(--success)]" aria-hidden="true" />Read-only evidence · private by design</span><div className="flex flex-wrap gap-5"><Link href="/dashboard" className="transition-colors hover:text-[var(--teal)]">Dashboard</Link><Link href="/integrations" className="transition-colors hover:text-[var(--teal)]">Evidence</Link><Link href="/profile" className="transition-colors hover:text-[var(--teal)]">Profile</Link></div></footer>
    </main>
  );
}
