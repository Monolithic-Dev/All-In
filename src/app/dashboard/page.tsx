/**
 * @file Dashboard UI page for bootstrapping new occasions or redeeming invite tokens.
 * Usage: Client route rendered at /dashboard without unauthenticated occasion listing endpoints.
 */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Sparkles, Plus, Ticket } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/apiClient";

export default function DashboardPage() {
  const router = useRouter();
  const [aiPrompt, setAiPrompt] = useState(
    "Team dinner for 4 in Indiranagar under ₹600 veg",
  );
  const [title, setTitle] = useState("Team Dinner");
  const [areaLabel, setAreaLabel] = useState("Indiranagar, Bengaluru");
  const [targetSize, setTargetSize] = useState(4);
  const [aiEngine, setAiEngine] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleAiParse(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { data } = await apiRequest<{
        title: string;
        areaLabel: string;
        targetSize: number;
        engine?: string;
      }>(
        "/api/v1/ai/parse-outing",
        { method: "POST", body: { prompt: aiPrompt } },
      );
      setTitle(data.title);
      setAreaLabel(data.areaLabel);
      setTargetSize(data.targetSize);
      setAiEngine(data.engine ?? null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "AI parse failed.");
    } finally {
      setBusy(false);
    }
  }

  /**
   * Submits the OpenAPI Create occasion payload and navigates to the new workspace.
   * Sends explicit adultConsent, approvedContext, FIXTURE mode, and offset startAt.
   */
  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const startAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      const res = await fetch("/api/v1/occasions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          areaLabel,
          targetSize,
          startAt,
          originalLabel: title,
          originalStart: startAt,
          approvedContext: true,
          adultConsent: true,
          mode: "FIXTURE",
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Failed to create occasion.");
        return;
      }
      const createdId = payload.data?.occasionId ?? payload.occasionId;
      router.push(`/o/${createdId}`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Redeems an invite token with adult consent and redirects into the occasion workspace.
   * Unwraps the OpenAPI Boot response envelope on HTTP 201.
   */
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
      const joinedId = payload.data?.occasionId ?? payload.occasionId;
      router.push(`/o/${joinedId}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell max-w-6xl">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Plan together, privately</p>
          <h1 className="text-4xl font-semibold tracking-[-0.04em] text-white">Your planning space</h1>
          <p className="text-sm text-zinc-400">
            Draft an outing, invite your group, and reach a plan everyone can approve.
          </p>
        </div>
        <span className="status-pill px-3 py-1.5">
          FIXTURE MODE · Zero External Writes
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="surface mb-8 border-amber-500/25 bg-gradient-to-br from-amber-500/10 via-zinc-900/80 to-zinc-900/80 p-6"
      >
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-300">
          <Sparkles className="h-4 w-4" />
          <span>AI Outing Assistant</span>
          {aiEngine && (
            <span className="rounded-full border border-amber-400/30 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-200">
              {aiEngine === "provider-assisted-v1" ? "Provider assisted" : "Private fallback"}
            </span>
          )}
        </div>
        <form onSubmit={handleAiParse} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={aiPrompt}
            onChange={(e) => setAiPrompt(e.target.value)}
            placeholder="Describe your outing (e.g. Team lunch for 5 in Koramangala under ₹500 veg)"
            className="field-control flex-1 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? "Drafting…" : "Auto-fill details"}
          </button>
        </form>
      </motion.section>

      <div className="grid gap-8 lg:grid-cols-2">
        <motion.form
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          onSubmit={handleCreate}
          className="surface flex flex-col gap-4 p-6"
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
              className="field-control px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-zinc-400">
            Area
            <input
              type="text"
              required
              value={areaLabel}
              onChange={(e) => setAreaLabel(e.target.value)}
              className="field-control px-3 py-2 text-sm"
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
              className="field-control px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="btn-primary mt-2 w-full px-4 py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? "Creating…" : "Create occasion"}
          </button>
        </motion.form>

        <motion.form
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          onSubmit={handleRedeem}
          className="surface flex flex-col gap-4 p-6"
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
              className="field-control px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="btn-secondary mt-auto w-full px-4 py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? "Joining…" : "Join occasion"}
          </button>
        </motion.form>
      </div>

      <section className="mt-12">
        <h2 className="mb-4 text-lg font-semibold text-white">
          Session Privacy Notice
        </h2>
        <p className="surface-muted p-6 text-sm text-zinc-400">
          Occasion workspaces are private and session-scoped. Create an occasion
          or paste an invite token above to enter.
        </p>
      </section>
    </main>
  );
}
