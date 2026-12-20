"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Lock,
  Plug,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const PILLARS = [
  { icon: Lock, title: "Private by default", description: "Budgets and dietary constraints stay encrypted and scoped to the person who submitted them." },
  { icon: ShieldCheck, title: "Evidence before opinion", description: "Every venue, fee, slot, and capacity fact is explicit, inspectable, and bound to the plan revision." },
  { icon: CheckCircle2, title: "One shared decision", description: "Everyone reviews the same version. A simulated receipt appears only after unanimous consent." },
];

const STEPS = [
  ["01", "Describe the outing", "Start with a sentence. The assistant turns it into a structured draft."],
  ["02", "Collect private inputs", "Invite your group. Each person contributes constraints without exposing numbers."],
  ["03", "Check the evidence", "The deterministic solver evaluates menu, fee, slot, and capacity facts."],
  ["04", "Reach a shared yes", "Members approve one revision together before the local receipt is issued."],
];

const PREVIEW_STEPS: ReadonlyArray<readonly [string, string, string, boolean]> = [
  ["01", "Private inputs collected", "6 members · encrypted", true],
  ["02", "Evidence checked", "Menu · fee · capacity", true],
  ["03", "Everyone reviews the same plan", "Consent pending", false],
];

export default function LandingPage() {
  return (
    <main className="app-shell">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="grid items-center gap-14 lg:grid-cols-[1.02fr_.98fr]"
      >
        <div>
          <span className="eyebrow inline-flex items-center gap-2"><Sparkles className="h-3.5 w-3.5" />A better way to decide together</span>
          <h1 className="mt-6 max-w-3xl text-5xl font-semibold leading-[0.98] tracking-[-0.065em] text-zinc-900 dark:text-white sm:text-7xl">Plans that feel good before you even arrive.</h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-zinc-600 dark:text-zinc-400 sm:text-lg">AllIn turns everyone&apos;s private constraints into one transparent, evidence-backed plan your group can confidently accept.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/new" className="btn-primary px-5 py-3.5 text-sm">Create an outing<ArrowRight className="h-4 w-4" /></Link>
            <Link href="/integrations" className="btn-secondary px-5 py-3.5 text-sm"><Plug className="h-4 w-4 text-amber-400" />Swiggy MCP Hub</Link>
            <Link href="/join" className="btn-ghost px-4 py-3.5 text-sm">Join with invite</Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="status-pill px-3 py-1.5">Private by default</span>
            <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-400" />No external writes in fixture mode</span>
            <span className="inline-flex items-center gap-2"><Lock className="h-4 w-4 text-amber-400" />Zero Private Disclosure</span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: "easeOut" }}
          className="surface hover-lift relative overflow-hidden p-5 sm:p-7"
        >
          <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-amber-300/10 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-center justify-between border-b border-black/10 pb-4 dark:border-white/10">
              <div><p className="eyebrow">Live planning workspace</p><p className="mt-1 text-sm font-semibold text-zinc-900 dark:text-white">Friday team dinner</p></div>
              <span className="status-pill px-2.5 py-1">Rev 04</span>
            </div>
            <div className="mt-6 space-y-5">
              {PREVIEW_STEPS.map(([step, title, detail, complete]) => (
                <div key={step} className="flex gap-4">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${complete ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-300" : "border-amber-300/40 bg-amber-300/10 text-amber-300"}`}>{step}</div>
                  <div className="min-w-0 flex-1 border-b border-black/10 pb-4 dark:border-white/10"><p className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</p><p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{detail}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl border border-amber-300/20 bg-amber-300/[0.07] px-4 py-3"><span className="text-xs font-semibold text-amber-700 dark:text-amber-200">One shared decision, no pressure</span><ArrowRight className="h-4 w-4 text-amber-400" /></div>
          </div>
        </motion.div>
      </motion.section>

      <section className="mt-24 grid gap-5 md:grid-cols-3">
        {PILLARS.map((pillar, idx) => { const Icon = pillar.icon; return (
          <motion.div key={pillar.title} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.45, delay: idx * 0.08 }} className="surface hover-lift p-6">
            <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-300/10 text-amber-600 dark:text-amber-300"><Icon className="h-5 w-5" /></div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-white">{pillar.title}</h2><p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{pillar.description}</p>
          </motion.div>
        ); })}
      </section>

      <motion.section id="how-it-works" initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.2 }} transition={{ duration: 0.5 }} className="surface mt-24 p-7 sm:p-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">A calm, deliberate flow</p><h2 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">From a rough idea to a shared yes.</h2></div><Cpu className="h-5 w-5 text-amber-400" /></div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{STEPS.map(([step, title, detail]) => <div key={step} className="surface-muted hover-lift p-5"><span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-300">{step}</span><h3 className="mt-3 text-sm font-semibold text-zinc-900 dark:text-white">{title}</h3><p className="mt-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{detail}</p></div>)}</div>
      </motion.section>

      <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-black/10 pt-8 text-xs text-zinc-500 dark:border-white/10"><span>AllIn · Fixture mode, no external writes</span><div className="flex gap-6"><Link href="/dashboard" className="hover:text-zinc-300">Dashboard</Link><Link href="/integrations" className="hover:text-zinc-300">Swiggy MCP</Link><Link href="/profile" className="hover:text-zinc-300">Profile</Link><Link href="/healthz" className="hover:text-zinc-300">Health</Link></div></footer>
    </main>
  );
}
