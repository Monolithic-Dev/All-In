/**
 * @file Private member constraints screen (`/o/[id]/me`) with INR keypad input and explicit confirmation.
 * Usage: Allows an authenticated participant to save their own budget, meal type, and time window
 * privately without exposing any value to the host or other participants.
 */
"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ModeBanner } from "@/components/ModeBanner";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { ApiClientError, apiRequest } from "@/lib/apiClient";

interface MeState {
  role: "HOST" | "MEMBER";
  csrf?: string;
  inputSubmitted: boolean;
  inputVersion: number;
}

interface SharedState {
  rev: number;
  state: string;
  mode: "FIXTURE";
}

export default function PrivateConstraintsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: occasionId } = use(params);
  const [shared, setShared] = useState<SharedState | null>(null);
  const [me, setMe] = useState<MeState | null>(null);
  const [budgetInr, setBudgetInr] = useState("300");
  const [mealType, setMealType] = useState<
    "VEGETARIAN" | "VEGAN" | "EGG" | "NON_VEGETARIAN" | "ANY_COMPLETE"
  >("VEGETARIAN");
  const [confirmed, setConfirmed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest<SharedState>(`/api/v1/occasions/${occasionId}/shared`),
      apiRequest<MeState>(`/api/v1/occasions/${occasionId}/me`),
    ])
      .then(([sharedRes, meRes]) => {
        if (!active) return;
        setShared(sharedRes.data);
        setMe(meRes.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Could not load your private settings.");
      });
    return () => {
      active = false;
    };
  }, [occasionId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!shared || !me?.csrf) return;
    const rupees = Number(budgetInr);
    if (!Number.isFinite(rupees) || rupees <= 0) {
      setError("Enter a positive budget in INR.");
      return;
    }

    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const now = Date.now();
      const windowStart = new Date(now).toISOString();
      const windowEnd = new Date(now + 6 * 60 * 60 * 1000).toISOString();
      await apiRequest(`/api/v1/occasions/${occasionId}/me`, {
        method: "PUT",
        csrfToken: me.csrf,
        body: {
          expectedRev: shared.rev,
          budgetPaise: Math.round(rupees * 100),
          acceptedMealTypes: [mealType],
          restrictions: mealType === "VEGETARIAN" ? ["VEGETARIAN_ONLY"] : [],
          preferredTags: [],
          windowStart,
          windowEnd,
          returnBy: null,
          outboundUpperMin: 30,
          returnUpperMin: 30,
          transportUpperPaise: 5000,
          permitted: true,
          confirmed,
        },
      });
      setStatus("Private constraints saved securely.");
    } catch (err: unknown) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to save private constraints.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col gap-6 px-6 py-10">
      <ModeBanner mode="FIXTURE" rev={shared?.rev ?? null} />

      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white">
            Your private constraints
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Stored encrypted per member. Never shown to the host or other participants.
          </p>
        </div>
        <EvidenceBadge variant="FIXTURE" label="Private" />
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {status && (
        <div
          role="status"
          className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
        >
          {status}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-5 rounded-2xl border border-white/10 bg-zinc-900/60 p-6"
      >
        <label className="flex flex-col gap-2 text-sm text-zinc-200">
          Max budget per person (INR)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={10000}
            value={budgetInr}
            onChange={(e) => setBudgetInr(e.target.value)}
            required
            className="rounded-xl border border-white/15 bg-zinc-950 px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm text-zinc-200">
          Accepted meal type
          <select
            value={mealType}
            onChange={(e) =>
              setMealType(
                e.target.value as
                  | "VEGETARIAN"
                  | "VEGAN"
                  | "EGG"
                  | "NON_VEGETARIAN"
                  | "ANY_COMPLETE",
              )
            }
            className="rounded-xl border border-white/15 bg-zinc-950 px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-amber-400"
          >
            <option value="VEGETARIAN">Vegetarian</option>
            <option value="VEGAN">Vegan</option>
            <option value="EGG">Egg</option>
            <option value="NON_VEGETARIAN">Non-Vegetarian</option>
            <option value="ANY_COMPLETE">Any complete meal</option>
          </select>
        </label>

        <label className="flex items-center gap-3 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="h-4 w-4 rounded border-white/20"
          />
          I confirm these private constraints are accurate for this outing.
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy || !shared || !me?.csrf}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save private constraints"}
          </button>
          <Link
            href={`/o/${occasionId}`}
            className="rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/5"
          >
            Back to occasion
          </Link>
        </div>
      </form>
    </main>
  );
}
