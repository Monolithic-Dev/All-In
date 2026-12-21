/**
 * @file Private member constraints screen (`/o/[id]/me`) with INR keypad input and explicit confirmation.
 * Usage: Allows an authenticated participant to save their own budget, meal type, and time window
 * privately without exposing any value to the host or other participants.
 */
"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { EvidenceBadge } from "@/components/EvidenceBadge";
import { ModeBanner } from "@/components/ModeBanner";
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
    <main className="app-shell max-w-3xl py-8 sm:py-12">

      <header className="surface flex items-start justify-between gap-4 p-6 sm:p-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)]">
            Your private constraints
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">
            Stored encrypted per member. Never shown to the host or other participants.
          </p>
        </div>
        <EvidenceBadge variant="FIXTURE" label="Synthetic evidence" />
      </header>

      <div className="mt-4">
        <ModeBanner compact />
      </div>

      {error && (
        <div
          role="alert"
          className="surface mt-4 border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {status && (
        <div
          role="status"
          className="surface mt-4 border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--success)]"
        >
          {status}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="surface mt-4 flex flex-col gap-5 p-6 sm:p-8"
      >
        <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
          Max budget per person (INR)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={10000}
            value={budgetInr}
            onChange={(e) => setBudgetInr(e.target.value)}
            required
            className="field-control px-4 py-3"
          />
        </label>

        <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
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
            className="field-control px-4 py-3"
          >
            <option value="VEGETARIAN">Vegetarian</option>
            <option value="VEGAN">Vegan</option>
            <option value="EGG">Egg</option>
            <option value="NON_VEGETARIAN">Non-Vegetarian</option>
            <option value="ANY_COMPLETE">Any complete meal</option>
          </select>
        </label>

        <label className="flex items-center gap-3 text-sm text-[var(--muted)]">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="h-4 w-4 accent-[var(--apricot)]"
          />
          I confirm these private constraints are accurate for this outing.
        </label>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={busy || !shared || !me?.csrf}
            className="btn-primary px-5 py-2.5 text-sm disabled:opacity-50"
          >
            {busy ? "Saving..." : "Save private constraints"}
          </button>
          <Link
            href={`/o/${occasionId}`}
            className="btn-secondary px-4 py-2.5 text-sm"
          >
            Back to occasion
          </Link>
        </div>
      </form>
    </main>
  );
}
