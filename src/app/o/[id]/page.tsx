"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getCsrfHeaders } from "@/shared/api/client";
import { useParams } from "next/navigation";

interface SharedView {
  id: string;
  title: string;
  areaLabel: string;
  targetSize: number;
  mode: string;
  state: string;
  rev: number;
  activeMemberCount: number;
  activePlan: {
    planId?: string;
    venueName: string;
    slotStartIso: string;
    slotEndIso: string;
    participantCount: number;
    evidenceRefs: string[];
  } | null;
  receipt: {
    reference: string;
    createdAt: string;
  } | null;
}

interface MeView {
  memberId: string;
  constraints: {
    budgetMaxPaise: number;
    dietaryTags: string[];
  } | null;
  myAssignment: {
    venueName: string;
    mealName: string;
    totalCostPaise: number;
  } | null;
  myDecision: "ACCEPT" | "DECLINE" | null;
}

interface EvidencePreview {
  status: string;
  sampleFacts: Array<{
    category: string;
    payload: Record<string, unknown>;
  }>;
}

export default function OccasionPage() {
  const params = useParams<{ id: string }>();
  const occasionId = params.id;

  const [shared, setShared] = useState<SharedView | null>(null);
  const [me, setMe] = useState<MeView | null>(null);
  const [evidencePreview, setEvidencePreview] = useState<EvidencePreview | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [budgetRupees, setBudgetRupees] = useState(600);
  const [dietaryTag, setDietaryTag] = useState("veg");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const [sRes, mRes] = await Promise.all([
        fetch(`/api/v1/occasions/${occasionId}/shared`),
        fetch(`/api/v1/occasions/${occasionId}/me`),
      ]);
      let sharedData: SharedView | null = null;
      if (sRes.ok) {
        sharedData = (await sRes.json()) as SharedView;
        setShared(sharedData);
      }
      if (mRes.ok) setMe(await mRes.json());
      if (sharedData) {
        const evidenceRes = await fetch(
          `/api/v1/mcp/status?area=${encodeURIComponent(sharedData.areaLabel)}`,
        );
        if (evidenceRes.ok) setEvidencePreview(await evidenceRes.json());
      }
    } catch {
      setError("Failed to load occasion state.");
    }
  }, [occasionId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function handleIssueInvite() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/invites`, {
        method: "POST",
        headers: getCsrfHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not issue invite.");
        return;
      }
      setInviteToken(data.inviteToken);
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveConstraints(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const now = Date.now();
      const res = await fetch(`/api/v1/occasions/${occasionId}/me`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getCsrfHeaders() },
        body: JSON.stringify({
          budgetMaxPaise: Math.round(budgetRupees * 100),
          dietaryTags: dietaryTag ? [dietaryTag] : [],
          timeWindowStartIso: new Date(now).toISOString(),
          timeWindowEndIso: new Date(now + 6 * 60 * 60 * 1000).toISOString(),
          adultConsentConfirmed: true,
            expectedRev: shared?.rev ?? 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not save constraints.");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterEvidence() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/evidence`, {
        method: "POST",
        headers: getCsrfHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Failed to register evidence.");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleFreeze() {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/freeze`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getCsrfHeaders() },
        body: JSON.stringify({ expectedRev: shared.rev }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error?.message ?? "Could not freeze roster."); return; }
      await refresh();
    } finally { setBusy(false); }
  }

  async function handleSolve() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/solve`, {
        method: "POST",
        headers: { ...getCsrfHeaders(), "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Solve failed.");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleConsent(decision: "ACCEPT" | "DECLINE") {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/consent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getCsrfHeaders() },
        body: JSON.stringify({ rev: shared.rev, decision }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Consent failed.");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReceipt() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/receipt`, {
        method: "POST",
        headers: {
          ...getCsrfHeaders(),
          "Idempotency-Key": `sim-${occasionId}-${shared?.rev ?? 1}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Receipt failed.");
        return;
      }
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-6 py-12">
      <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-300">
        <span>FIXTURE MODE — Synthetic evidence only. No external writes.</span>
        <span>Rev {shared?.rev ?? "-"}</span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </div>
      )}

      {shared && (
        <section className="rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-stone-50">
                {shared.title}
              </h1>
              <p className="text-sm text-stone-400">
                {shared.areaLabel} · {shared.activeMemberCount}/
                {shared.targetSize} members · private inputs stay hidden
              </p>
            </div>
            <span className="rounded-full border border-stone-700 bg-stone-800 px-3 py-1 text-xs font-semibold text-amber-300">
              {shared.state}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              href={`/o/${occasionId}/discover`}
              className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300"
            >
              Discover venues
            </Link>
            {(shared.state === "STALE" || shared.state === "UNRESOLVED" || shared.state === "NEEDS_EVIDENCE") && (
              <Link href={`/o/${occasionId}/repair`} className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                Repair plan
              </Link>
            )}
            <button
              type="button"
              onClick={handleIssueInvite}
              disabled={busy}
              className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700"
            >
              Issue Invite Link
            </button>
            <button
              type="button"
              onClick={handleRegisterEvidence}
              disabled={busy}
              className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700"
            >
              Load evidence preview
            </button>
            <button type="button" onClick={handleFreeze} disabled={busy} className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              Freeze roster
            </button>
            <button
              type="button"
              onClick={handleSolve}
              disabled={busy}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
            >
              Run Deterministic Solver
            </button>
          </div>

          {inviteToken && (
            <div className="mt-4 rounded-lg border border-stone-700 bg-stone-950 p-3 text-xs text-stone-300">
              Invite Token:{" "}
              <code className="select-all text-amber-300">{inviteToken}</code>
            </div>
          )}
        </section>
      )}

      {evidencePreview && (
        <section className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-500">Evidence preview</p>
              <h2 className="mt-1 text-lg font-semibold text-stone-900 dark:text-stone-100">Available dining option</h2>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">Review the source before loading it into the planner.</p>
            </div>
            <span className="rounded-full border border-amber-500/30 px-3 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              {evidencePreview.status === "connected" ? "Swiggy MCP" : "Local fixture"}
            </span>
          </div>
          {evidencePreview.sampleFacts.filter((fact) => fact.category === "MENU").map((fact) => (
            <div key={String(fact.payload.venueId)} className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-black/10 bg-white p-4 dark:border-white/10 dark:bg-zinc-950">
              <div>
                <p className="font-semibold text-zinc-900 dark:text-white">{String(fact.payload.venueName ?? "Dining venue")}</p>
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{String(fact.payload.mealName ?? "Menu option")}</p>
              </div>
              <p className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">₹{(Number(fact.payload.basePricePaise ?? 0) / 100).toFixed(0)} / person</p>
            </div>
          ))}
        </section>
      )}

      <section className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSaveConstraints}
          className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6"
        >
          <h2 className="text-lg font-semibold text-stone-100">
            My Private Constraints
          </h2>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Max Budget (INR)
            <input
              type="number"
              min={50}
              max={10000}
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(Number(e.target.value))}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-stone-300">
            Dietary Tag
            <input
              type="text"
              value={dietaryTag}
              onChange={(e) => setDietaryTag(e.target.value)}
              className="rounded-lg border border-stone-700 bg-stone-950 px-3 py-2 text-stone-100"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-white"
          >
            Save Private Constraints
          </button>
        </form>

        <div className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
          <h2 className="text-lg font-semibold text-stone-100">
            My Proposal & Consent
          </h2>
          {me?.myAssignment ? (
            <div className="rounded-lg border border-stone-700 bg-stone-950 p-4 text-sm text-stone-200">
              <p className="font-medium text-amber-300">
                {me.myAssignment.venueName}
              </p>
              <p>Meal: {me.myAssignment.mealName}</p>
              <p>
                Total: ₹{(me.myAssignment.totalCostPaise / 100).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-stone-400">
                Your decision: {me.myDecision ?? "Pending"}
              </p>
            </div>
          ) : (
            <p className="text-sm text-stone-400">
              No active proposal yet. Submit constraints, register evidence, and
              run the solver.
            </p>
          )}

          {shared?.activePlan && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleConsent("ACCEPT")}
                disabled={busy}
                className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-emerald-400"
              >
                Accept Plan (Rev {shared.rev})
              </button>
              <button
                type="button"
                onClick={() => handleConsent("DECLINE")}
                disabled={busy}
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20"
              >
                Decline
              </button>
              {shared.state === "READY_SIM" && (
                <button
                  type="button"
                  onClick={handleReceipt}
                  disabled={busy}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400"
                >
                  Issue Simulated Receipt
                </button>
              )}
            </div>
          )}

          {shared?.receipt && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              Simulated Receipt:{" "}
              <strong className="font-mono">{shared.receipt.reference}</strong>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
