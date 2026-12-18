"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  Lock,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Plug,
  Cpu,
} from "lucide-react";

const PILLARS = [
  {
    icon: Lock,
    title: "Zero Private Disclosure",
    description:
      "Budgets and dietary constraints are AES-256-GCM encrypted with occasion-member AAD. Only you see your numbers.",
  },
  {
    icon: ShieldCheck,
    title: "Deterministic Evidence Solver",
    description:
      "Every venue, fee, slot, and capacity is backed by immutable Swiggy MCP / fixture facts—never guessed or hallucinated.",
  },
  {
    icon: CheckCircle2,
    title: "Unanimous Version-Bound Consent",
    description:
      "Every active member signs off on the exact plan revision (rev) before any local simulated receipt is issued.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Draft with AI",
    detail:
      "Describe your outing in plain English. AllIn structures group size, area, and budget defaults.",
  },
  {
    step: "02",
    title: "Collect Encrypted Inputs",
    detail:
      "Each member joins via invite token and submits private constraints—invisible to the host and peers.",
  },
  {
    step: "03",
    title: "Solve with Swiggy MCP",
    detail:
      "The deterministic solver evaluates real menu, fee, slot, and capacity facts in integer paise.",
  },
  {
    step: "04",
    title: "Unanimous Sign-Off",
    detail:
      "Members accept the exact HMAC-signed revision. Unanimous acceptance unlocks a simulated receipt.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 py-16">
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center text-center"
      >
        <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
          AllIn 2.0 · Privacy-Preserving Group Planning
        </span>

        <h1 className="max-w-4xl text-4xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-6xl lg:text-7xl">
          Group plans everyone can{" "}
          <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-rose-400 bg-clip-text text-transparent">
            actually say yes to.
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400 sm:text-lg">
          Coordinate group dining and outings without awkward budget reveals.
          Encrypted individual constraints, AI-assisted drafting, Swiggy MCP
          evidence, and unanimous version-bound consent.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/new"
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-semibold text-zinc-950 shadow-lg shadow-amber-500/25 transition hover:brightness-110"
          >
            <span>Create an outing</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/integrations"
            className="flex items-center gap-2 rounded-xl border border-black/15 bg-black/5 px-6 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-black/10 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
          >
            <Plug className="h-4 w-4 text-amber-400" />
            <span>Swiggy MCP Hub</span>
          </Link>
          <Link
            href="/join"
            className="flex items-center gap-2 rounded-xl border border-black/15 bg-black/5 px-6 py-3 text-sm font-semibold text-zinc-900 transition hover:bg-black/10 dark:border-white/15 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
          >
            Join with invite
          </Link>
        </div>
      </motion.section>

      <section className="mt-24 grid gap-6 md:grid-cols-3">
        {PILLARS.map((pillar, idx) => {
          const Icon = pillar.icon;
          return (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="rounded-2xl border border-black/10 bg-white/80 p-6 shadow-sm backdrop-blur-sm dark:border-white/10 dark:bg-zinc-900/60"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold text-zinc-900 dark:text-white">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {pillar.description}
              </p>
            </motion.div>
          );
        })}
      </section>

      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5 }}
        className="mt-24 rounded-3xl border border-black/10 bg-white/80 p-8 shadow-sm dark:border-white/10 dark:bg-gradient-to-br dark:from-zinc-900/90 dark:to-zinc-950 sm:p-12"
      >
        <div className="mb-8 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
          <Cpu className="h-4 w-4" />
          <span>How AllIn Works</span>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-black/5 bg-black/[0.02] p-5 dark:border-white/5 dark:bg-white/[0.02]"
            >
              <span className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
                {s.step}
              </span>
              <h3 className="mt-2 text-sm font-semibold text-zinc-900 dark:text-white">
                {s.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {s.detail}
              </p>
            </div>
          ))}
        </div>
      </motion.section>

      <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-8 text-xs text-zinc-500">
        <span>AllIn 2.0 · Fixture Mode (No External Writes)</span>
        <div className="flex gap-6">
          <Link href="/dashboard" className="hover:text-zinc-300">
            Dashboard
          </Link>
          <Link href="/integrations" className="hover:text-zinc-300">
            Swiggy MCP
          </Link>
          <Link href="/profile" className="hover:text-zinc-300">
            Profile
          </Link>
          <Link href="/healthz" className="hover:text-zinc-300">
            Health
          </Link>
        </div>
      </footer>
    </main>
  );
}
