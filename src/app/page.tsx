"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShieldCheck, Lock, CheckCircle2, Sparkles } from "lucide-react";

const FEATURES = [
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
      "Every venue, fee, slot, and capacity is backed by immutable synthetic fixture facts—never guessed or hallucinated.",
  },
  {
    icon: CheckCircle2,
    title: "Unanimous Version-Bound Consent",
    description:
      "Every active member signs off on the exact plan revision (rev) before any local simulated receipt is issued.",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(2);
  const [approvedContext, setApprovedContext] = useState(true);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const plannedStartIso = new Date(
        Date.now() + 2 * 60 * 60 * 1000,
      ).toISOString();
      const res = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          areaLabel,
          targetSize,
          plannedStartIso,
          approvedContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to create occasion.");
        return;
      }
      router.push(`/o/${data.occasionId}`);
    } catch {
      setError("Network error while creating occasion.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/invites/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inviteToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to redeem invite.");
        return;
      }
      router.push(`/o/${data.occasionId}`);
    } catch {
      setError("Network error while redeeming invite.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-14">
      <div className="mb-10 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-300">
        <span className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5" />
          FIXTURE MODE — Synthetic evidence only. No external writes.
        </span>
        <span>AllIn 2.0</span>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
      >
        <h1 className="text-4xl font-semibold tracking-tight text-stone-50 sm:text-6xl">
          Group plans everyone can say yes to.
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-stone-400 sm:text-lg">
          Private individual constraints, deterministic evidence-backed
          planning, and unanimous version-bound consent.
        </p>
      </motion.section>

      {error && (
        <div
          role="alert"
          className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45, delay: 0.1 }}
        className="mt-10 grid gap-8 md:grid-cols-2"
      >
        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-stone-100">
            Create an Occasion
          </h2>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Title
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100 focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Area
            <input
              type="text"
              required
              value={areaLabel}
              onChange={(e) => setAreaLabel(e.target.value)}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100 focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Target Group Size (2–12)
            <input
              type="number"
              min={2}
              max={12}
              required
              value={targetSize}
              onChange={(e) => setTargetSize(Number(e.target.value))}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100 focus:border-amber-500 focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-300">
            <input
              type="checkbox"
              checked={approvedContext}
              onChange={(e) => setApprovedContext(e.target.checked)}
            />
            Confirm voluntary adult group context
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-semibold text-stone-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {loading ? "Creating..." : "Create Occasion"}
          </button>
        </form>

        <form
          onSubmit={handleRedeem}
          className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6 shadow-xl"
        >
          <h2 className="text-lg font-semibold text-stone-100">
            Join with Invite Token
          </h2>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Invite Token
            <input
              type="text"
              required
              placeholder="Paste invite token..."
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100 focus:border-amber-500 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="mt-auto rounded-lg border border-stone-700 bg-stone-800 px-4 py-2.5 text-sm font-semibold text-stone-100 transition hover:bg-stone-700 disabled:opacity-50"
          >
            {loading ? "Joining..." : "Redeem Invite"}
          </button>
        </form>
      </motion.section>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        {FEATURES.map((feat, idx) => {
          const Icon = feat.icon;
          return (
            <motion.div
              key={feat.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="rounded-2xl border border-stone-800/80 bg-stone-900/40 p-6"
            >
              <Icon className="mb-3 h-5 w-5 text-amber-400" />
              <h3 className="text-sm font-semibold text-stone-100">
                {feat.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-stone-400">
                {feat.description}
              </p>
            </motion.div>
          );
        })}
      </section>
    </main>
  );
}
