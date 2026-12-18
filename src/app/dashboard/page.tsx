"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, Plus, ArrowRight, Ticket } from "lucide-react";

interface OccasionRow {
  id: string;
  title: string;
  areaLabel: string;
  targetSize: number;
  state: string;
  rev: number;
  mode: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [occasions, setOccasions] = useState<OccasionRow[]>([]);
  const [aiPrompt, setAiPrompt] = useState(
    "Team dinner for 4 in Indiranagar under ₹600 veg",
  );
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loadingOccasions, setLoadingOccasions] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/api/v1/occasions", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (res.ok) {
          setOccasions(data.occasions ?? []);
        } else {
          setError(data.error?.message ?? "Could not load your occasions.");
        }
      } catch {
        setError("Could not reach AllIn. Check your connection and try again.");
      } finally {
        setLoadingOccasions(false);
      }
    }
    void load();
  }, []);

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/v1/ai/parse-outing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "AI parse failed.");
        return;
      }
      setTitle(data.title);
      setAreaLabel(data.areaLabel);
      setTargetSize(data.targetSize);
    } finally {
      setBusy(false);
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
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
          approvedContext: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to create occasion.");
        return;
      }
      router.push(`/o/${data.occasionId}`);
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
        body: JSON.stringify({ inviteToken }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to redeem invite.");
        return;
      }
      router.push(`/o/${data.occasionId}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-amber-400">Plan together, privately</p>
          <h1 className="text-3xl font-bold tracking-tight text-white">Your planning space</h1>
          <p className="text-sm text-zinc-400">
            Draft an outing, invite your group, and reach a plan everyone can approve.
          </p>
        </div>
        <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-medium text-amber-300">
          FIXTURE MODE · Zero External Writes
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-zinc-900/80 p-6"
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
          <Sparkles className="h-4 w-4" />
          <span>AI Outing Assistant</span>
        </div>
        <form onSubmit={handleAiParse} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe your outing (e.g. Team lunch for 5 in Koramangala under ₹500 veg)"
            className="flex-1 rounded-xl border border-white/10 bg-zinc-950/90 px-4 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {busy ? "Drafting…" : "Auto-fill details"}
          </button>
        </form>
      </motion.section>

      <div className="grid gap-8 lg:grid-cols-2">
        <form
          onSubmit={handleCreate}
          className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-900/60 p-6"
        >
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <Plus className="h-4 w-4 text-amber-400" />
            <span>Create Occasion</span>
          </div>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Title
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Area
            <input
              type="text"
              required
              value={areaLabel}
              onChange={(e) => setAreaLabel(e.target.value)}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Target Group Size (2–12)
            <input
              type="number"
              min={2}
              max={12}
              required
              value={targetSize}
              onChange={(e) => setTargetSize(Number(e.target.value))}
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mt-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition hover:brightness-110 disabled:opacity-50"
          >
            {busy ? "Creating…" : "Create occasion"}
          </button>
        </form>

        <form
          onSubmit={handleRedeem}
          className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-zinc-900/60 p-6"
        >
          <div className="flex items-center gap-2 text-base font-semibold text-white">
            <Ticket className="h-4 w-4 text-emerald-400" />
            <span>Join via Invite Token</span>
          </div>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Invite Token
            <input
              type="text"
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste invite token..."
              className="rounded-lg border border-white/10 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mt-auto rounded-lg border border-white/15 bg-zinc-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-700 disabled:opacity-50"
          >
            {busy ? "Joining…" : "Join occasion"}
          </button>
        </form>
      </div>

      <section className="mt-12">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Recent Occasions
        </h2>
        {loadingOccasions ? (
          <div className="rounded-xl border border-white/10 bg-zinc-900/40 p-6 text-sm text-zinc-400" aria-live="polite">
            Loading your occasions…
          </div>
        ) : occasions.length === 0 ? (
          <p className="rounded-xl border border-white/10 bg-zinc-900/40 p-6 text-sm text-zinc-400">
            No occasions yet. Create one above to get started.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {occasions.map((occ) => (
              <Link
                key={occ.id}
                href={`/o/${occ.id}`}
                className="group flex flex-col justify-between rounded-xl border border-white/10 bg-zinc-900/50 p-5 transition hover:border-amber-500/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white group-hover:text-amber-300">
                      {occ.title}
                    </span>
                    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                      {occ.state}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">
                    {occ.areaLabel} · {occ.targetSize} people · Rev {occ.rev}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-1 text-xs font-medium text-amber-400">
                  <span>Open workspace</span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
