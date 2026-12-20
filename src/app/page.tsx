"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Lock,
  Plug,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";

const PILLARS = [
  {
    icon: Lock,
    title: "Private by default",
    description: "Budgets and dietary constraints stay scoped to the person who shared them.",
  },
  {
    icon: ShieldCheck,
    title: "Evidence before opinion",
    description: "Menu, fee, slot, and capacity facts are dated and attached to each plan.",
  },
  {
    icon: CheckCircle2,
    title: "One shared decision",
    description: "Everyone reviews the same revision before a simulated receipt is issued.",
  },
];

const STEPS = [
  ["01", "Describe the outing", "Start with the rough idea. AllIn turns it into a useful first draft."],
  ["02", "Invite your people", "Everyone adds their own constraints without exposing private numbers."],
  ["03", "Check the facts", "The planner weighs evidence for the menu, fee, time, and capacity."],
  ["04", "Reach a shared yes", "A plan is ready only when everyone has had a chance to review it."],
];

const PREVIEW_STEPS: ReadonlyArray<readonly [string, string, string, boolean]> = [
  ["01", "Private inputs collected", "6 members · kept separate", true],
  ["02", "Evidence checked", "Menu · fee · capacity", true],
  ["03", "Everyone reviews the same plan", "Consent pending", false],
];

export default function LandingPage() {
  return (
    <main className="app-shell">
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="grid items-center gap-14 lg:grid-cols-[1.12fr_.88fr] lg:gap-20"
      >
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[color-mix(in_srgb,var(--teal)_22%,var(--line))] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--teal)] shadow-sm">
            <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
            Private group planning
          </div>
          <h1 className="mt-7 max-w-3xl text-[clamp(3rem,6vw,5.4rem)] font-semibold leading-[0.94] tracking-[-0.085em] text-[var(--ink)]">
            Keep the plan.
            <br />
            Include everyone.
          </h1>
          <p className="mt-7 max-w-xl text-[1.02rem] leading-8 text-[var(--muted)] sm:text-lg">
            AllIn turns everyone&apos;s private constraints into one transparent,
            evidence-backed plan your group can confidently accept.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/new" className="btn-primary px-5 py-3.5">
              Create an outing
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/join" className="btn-secondary px-5 py-3.5">
              Join with invite
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs font-medium text-[var(--muted)]">
            <span className="inline-flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--apricot-soft)] text-[var(--teal)]">
                <Check className="h-3 w-3" aria-hidden="true" />
              </span>
              No registration wall
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
              No external writes in fixture mode
            </span>
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 text-[var(--teal)]" aria-hidden="true" />
              Zero Private Disclosure
            </span>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.97, y: 14 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="surface-teal relative overflow-hidden p-6 sm:p-8"
        >
          <div className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[var(--apricot)]/20 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <div className="flex items-start justify-between gap-4 border-b border-white/20 pb-5">
              <div>
                <p className="text-xs font-semibold text-white/70">A plan in progress</p>
                <p className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-white">Friday team dinner</p>
                <p className="mt-1 text-sm text-white/65">Indiranagar · 6 people · 7:30 pm</p>
              </div>
              <span className="rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-white">Rev 04</span>
            </div>
            <div className="mt-6 space-y-1">
              {PREVIEW_STEPS.map(([step, title, detail, complete]) => (
                <div key={step} className="relative flex gap-4 py-4">
                  <div className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${complete ? "border-[var(--apricot)] bg-[var(--apricot)] text-[var(--ink)]" : "border-white/40 bg-white/10 text-white"}`}>
                    {complete ? <Check className="h-4 w-4" aria-hidden="true" /> : step}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{title}</p>
                    <p className="mt-1 text-xs text-white/65">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl border border-white/15 bg-white/10 px-4 py-3.5">
              <span className="text-xs font-semibold text-[var(--apricot)]">One shared decision, no pressure</span>
              <ArrowRight className="h-4 w-4 text-[var(--apricot)]" aria-hidden="true" />
            </div>
          </div>
          <div className="hero-note absolute -bottom-5 -left-5 hidden items-center gap-3 px-4 py-3 text-xs sm:flex">
            <Lock className="h-4 w-4 text-[var(--apricot)]" aria-hidden="true" />
            <span><strong className="font-semibold">Personal details</strong><br /><span className="text-white/65">stay yours, by design</span></span>
          </div>
        </motion.div>
      </motion.section>

      <section className="section-rule mt-24 grid gap-0 md:grid-cols-3">
        {PILLARS.map((pillar, index) => {
          const Icon = pillar.icon;
          return (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.38, delay: index * 0.06 }}
              className={`py-8 md:px-7 ${index > 0 ? "border-t border-[var(--line)] md:border-l md:border-t-0" : "md:pr-7"}`}
            >
              <Icon className="h-5 w-5 text-[var(--teal)]" aria-hidden="true" />
              <h2 className="mt-5 text-base font-semibold text-[var(--ink)]">{pillar.title}</h2>
              <p className="mt-2 max-w-xs text-sm leading-6 text-[var(--muted)]">{pillar.description}</p>
            </motion.div>
          );
        })}
      </section>

      <motion.section
        id="how-it-works"
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.42 }}
        className="section-rule mt-16 pt-10 sm:mt-20 sm:pt-12"
      >
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">A calm, deliberate flow</p>
            <h2 className="mt-2 max-w-xl text-3xl font-semibold tracking-[-0.055em] text-[var(--ink)] sm:text-4xl">From a rough idea to a shared yes.</h2>
          </div>
          <Link href="/integrations" className="btn-ghost px-3 py-2 text-sm">
            <Plug className="h-4 w-4" aria-hidden="true" />
            Swiggy MCP details
          </Link>
        </div>
        <div className="grid gap-0 border-y border-[var(--line)] sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([step, title, detail], index) => (
            <div key={step} className={`py-6 ${index > 0 ? "border-t border-[var(--line)] sm:border-l sm:border-t-0 sm:pl-6 lg:border-t-0" : "sm:pr-6"}`}>
              <span className="font-mono text-xs font-semibold text-[var(--teal)]">{step}</span>
              <h3 className="mt-3 text-sm font-semibold text-[var(--ink)]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{detail}</p>
            </div>
          ))}
        </div>
      </motion.section>

      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted)] sm:mt-20">
        <span>AllIn · Fixture mode, no external writes</span>
        <div className="flex flex-wrap gap-5">
          <Link href="/dashboard" className="transition-colors hover:text-[var(--teal)]">Dashboard</Link>
          <Link href="/integrations" className="transition-colors hover:text-[var(--teal)]">Swiggy MCP</Link>
          <Link href="/profile" className="transition-colors hover:text-[var(--teal)]">Profile</Link>
          <Link href="/healthz" className="transition-colors hover:text-[var(--teal)]">Health</Link>
        </div>
      </footer>
    </main>
  );
}
