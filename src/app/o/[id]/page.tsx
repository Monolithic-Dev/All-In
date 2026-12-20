/**
 * @file Session-scoped Occasion Workspace UI component.
 * Usage: Client route rendered at /o/[id] displaying shared status, private constraint editor,
 * fixture evidence trigger, solver action, and personal proposal decision controls.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";

interface SharedView {
  occasionId: string;
  rev: number;
  state: string;
  mode: string;
  rosterSize: number;
  expiresAt: string;
  title: string;
  areaLabel: string;
  targetSize: number;
  startAt: string;
  originalLabel: string | null;
  originalStart: string | null;
}

interface MeView {
  memberId: string;
  role?: "HOST" | "MEMBER";
  csrf?: string;
  expectedRev?: number;
  input?: {
    budgetPaise: number;
    acceptedMealTypes: string[];
    restrictions: string[];
  } | null;
  myAssignment?: {
    venueName: string;
    mealName: string;
    totalCostPaise: number;
  } | null;
  decision?: "ACCEPT" | "DECLINE" | null;
  myDecision?: "ACCEPT" | "DECLINE" | null;
}

interface OwnProposalView {
  planId: string;
  rev: number;
  venueLabel: string;
  ownMealLabel: string;
  totalUpperPaise: number;
  decision: "ACCEPT" | "DECLINE" | null;
}

interface CandidateView {
  candidateId: string;
  venueLabel: string;
  startAt: string;
  changeLabel: string;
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
  const [ownProposal, setOwnProposal] = useState<OwnProposalView | null>(null);
  const [batchId, setBatchId] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidateView[]>([]);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [receiptRef, setReceiptRef] = useState<string | null>(null);
  const [budgetRupees, setBudgetRupees] = useState(600);
  const [dietaryTag, setDietaryTag] = useState("veg");
  const [constraintsSaved, setConstraintsSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    const [sResult, mResult] = await Promise.allSettled([
      fetch(`/api/v1/occasions/${occasionId}`),
      fetch(`/api/v1/occasions/${occasionId}/me`),
    ]);

    let sharedData: SharedView | null = null;
    if (sResult.status === "fulfilled" && sResult.value.ok) {
      const payload = await sResult.value.json();
      sharedData = (payload.data ?? payload) as SharedView;
      setShared((current) =>
        !current || sharedData!.rev >= current.rev ? sharedData : current,
      );
    }
    if (mResult.status === "fulfilled" && mResult.value.ok) {
      const payload = await mResult.value.json();
      setMe(payload.data ?? payload);
    }

    // These are secondary reads. A transient failure must not blank the
    // primary occasion workspace or prevent private constraints from loading.
    const [pResult, rResult] = await Promise.allSettled([
      fetch(`/api/v1/occasions/${occasionId}/proposal/me`),
      fetch(`/api/v1/occasions/${occasionId}/receipt`),
    ]);
    if (pResult.status === "fulfilled" && pResult.value.ok) {
      const payload = await pResult.value.json();
      setOwnProposal(payload.data ?? null);
    }
    if (rResult.status === "fulfilled" && rResult.value.ok) {
      const payload = await rResult.value.json();
      const rec = payload.data ?? null;
      if (rec?.reference) setReceiptRef(rec.reference);
    }
    if (sharedData) {
      try {
        const evidenceRes = await fetch(
          `/api/v1/mcp/status?area=${encodeURIComponent(sharedData.areaLabel)}`,
        );
        if (evidenceRes.ok) setEvidencePreview(await evidenceRes.json());
      } catch {
        // MCP status is advisory; keep the occasion usable when it is slow.
      }
    }
    if (!sharedData && sResult.status === "rejected") {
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
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({ expectedRev: shared?.rev ?? me?.expectedRev ?? 1 }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Could not issue invite.");
        return;
      }
      const data = payload.data ?? payload;
      setInviteToken(data.inviteToken ?? data.inviteLink ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function handleFreezeRoster() {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/freeze`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({ expectedRev: shared.rev }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Could not freeze roster.");
        return;
      }
      // Apply the authoritative mutation response immediately. An initial
      // page-load GET may still be in flight and must not overwrite this newer
      // READY_TO_PLAN state with stale COLLECTING data.
      const frozen = (payload.data ?? payload) as SharedView;
      setShared((current) =>
        !current || frozen.rev >= current.rev ? frozen : current,
      );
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
      const expectedRev = shared?.rev ?? me?.expectedRev ?? 1;
      const isVeg = dietaryTag.toLowerCase().includes("veg");
      const res = await fetch(`/api/v1/occasions/${occasionId}/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({
          expectedRev,
          budgetPaise: Math.round(budgetRupees * 100),
          acceptedMealTypes: isVeg ? ["VEGETARIAN"] : ["ANY_COMPLETE"],
          restrictions: isVeg ? ["VEGETARIAN_ONLY"] : [],
          preferredTags: [],
          windowStart: new Date(now).toISOString(),
          windowEnd: new Date(now + 6 * 60 * 60 * 1000).toISOString(),
          returnBy: null,
          outboundUpperMin: 30,
          returnUpperMin: 30,
          transportUpperPaise: 10000,
          permitted: true,
          confirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Could not save constraints.");
        return;
      }
      setConstraintsSaved(true);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterEvidence() {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/evidence/batch`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({
          expectedRev: shared.rev,
          fixtureRefs: [
            "fixture:menu:bowl-1",
            "fixture:charge:1",
            "fixture:slot:1",
            "fixture:cap:1",
          ],
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Failed to register evidence.");
        return;
      }
      const data = payload.data ?? payload;
      if (data.batchId) setBatchId(data.batchId);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleRepair() {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/repair`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}) },
        body: JSON.stringify({ expectedRev: shared.rev }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Could not start repair.");
        return;
      }
      setBatchId(null);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleSolve() {
    if (!shared || !batchId) {
      setError("Register an evidence batch before solving.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/solve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({
          expectedRev: shared.rev,
          batchId,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Solve failed.");
        return;
      }
      const data = payload.data ?? payload;
      setCandidates(data.candidates ?? []);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handlePropose(candidateId: string) {
    if (!shared) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/proposals`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({
          expectedRev: shared.rev,
          candidateId,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Proposal failed.");
        return;
      }
      const proposal = payload.data ?? payload;
      // Keep the mutation response authoritative; a stale bootstrap/read
      // request must not put the workspace back into READY_TO_PLAN.
      setShared((current) =>
        current
          ? { ...current, state: proposal.state, rev: proposal.rev }
          : current,
      );
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleConsent(decision: "ACCEPT" | "DECLINE") {
    if (!shared || !ownProposal) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/v1/occasions/${occasionId}/proposals/${ownProposal.planId}/decision`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
          },
          body: JSON.stringify({ expectedRev: shared.rev, decision }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message ?? "Consent failed.");
        return;
      }
      const result = data.data ?? data;
      setOwnProposal((prev) => (prev ? { ...prev, decision: result.decision } : prev));
      setShared((current) =>
        current && result.rev >= current.rev
          ? { ...current, state: result.state, rev: result.rev }
          : current,
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleReceipt() {
    if (!shared || !ownProposal) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/occasions/${occasionId}/sim-receipt`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": crypto.randomUUID(),
          ...(me?.csrf ? { "X-CSRF-Token": me.csrf } : {}),
        },
        body: JSON.stringify({
          expectedRev: shared.rev,
          planId: ownProposal.planId,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error?.message ?? "Receipt failed.");
        return;
      }
      const data = payload.data ?? payload;
      setReceiptRef(data.reference ?? null);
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
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="rounded-2xl border border-stone-800 bg-stone-900/60 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-semibold text-stone-50">
                {shared.title}
              </h1>
              <p className="text-sm text-stone-400">
                {shared.areaLabel} · {shared.rosterSize}/{shared.targetSize}{" "}
                members · private inputs stay hidden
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
            <button
              type="button"
              onClick={handleIssueInvite}
              disabled={busy || !me?.csrf}
              className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700 disabled:opacity-50"
            >
              Issue Invite Link
            </button>
            <button
              type="button"
              onClick={handleFreezeRoster}
              disabled={busy || !me?.csrf}
              className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700 disabled:opacity-50"
            >
              Freeze Roster
            </button>
            <button
              type="button"
              onClick={handleRegisterEvidence}
              disabled={busy || !me?.csrf}
              className="rounded-lg border border-stone-700 bg-stone-800 px-3 py-2 text-xs font-medium text-stone-100 hover:bg-stone-700 disabled:opacity-50"
            >
              Register Fixture Evidence
            </button>
            {shared.state === "STALE" && me?.role === "HOST" && (
              <button
                type="button"
                onClick={handleRepair}
                disabled={busy || !me?.csrf}
                className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-500/20 dark:text-red-200 disabled:opacity-50"
              >
                Start Repair
              </button>
            )}
            <button
              type="button"
              onClick={handleSolve}
              disabled={busy || !me?.csrf || !batchId}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
            >
              Run Deterministic Solver
            </button>
          </div>

          {candidates.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {candidates.map((cand) => (
                <div
                  key={cand.candidateId}
                  className="flex items-center justify-between rounded-lg border border-stone-700 bg-stone-950 p-3 text-xs text-stone-200"
                >
                  <div>
                    <span className="font-semibold text-amber-300">
                      {cand.venueLabel}
                    </span>{" "}
                    · {cand.changeLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePropose(cand.candidateId)}
                    disabled={busy || !me?.csrf}
                    className="rounded bg-amber-500 px-3 py-1 font-semibold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                  >
                    Propose Candidate
                  </button>
                </div>
              ))}
            </div>
          )}

          {inviteToken && (
            <div className="mt-4 rounded-lg border border-stone-700 bg-stone-950 p-3 text-xs text-stone-300">
              Invite Token:{" "}
              <code className="select-all text-amber-300">{inviteToken}</code>
            </div>
          )}
          {batchId && (
            <p className="mt-2 text-xs text-emerald-300">
              Evidence batch ready
            </p>
          )}
        </motion.section>
      )}

      {evidencePreview && (
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
          className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6"
        >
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
        </motion.section>
      )}

      <motion.section
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
        className="grid gap-6 md:grid-cols-2"
      >
        <form
          onSubmit={handleSaveConstraints}
          className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-stone-100">
              My Private Constraints
            </h2>
            <Link
              href={`/o/${occasionId}/me`}
              className="text-xs font-semibold text-amber-300 underline-offset-4 hover:underline"
            >
              Open private settings
            </Link>
          </div>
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
            disabled={busy || !me?.csrf}
            className="rounded-lg bg-stone-100 px-4 py-2 text-sm font-semibold text-stone-950 hover:bg-white disabled:opacity-50"
          >
            Save Private Constraints
          </button>
          {(constraintsSaved || me?.input) && (
            <p className="text-xs text-emerald-400">Constraints saved</p>
          )}
        </form>

        <div className="flex flex-col gap-4 rounded-2xl border border-stone-800 bg-stone-900/60 p-6">
          <h2 className="text-lg font-semibold text-stone-100">
            My Proposal & Consent
          </h2>
          {ownProposal ? (
            <div className="rounded-lg border border-stone-700 bg-stone-950 p-4 text-sm text-stone-200">
              <p className="font-medium text-amber-300">
                {ownProposal.venueLabel}
              </p>
              <p>Meal: {ownProposal.ownMealLabel}</p>
              <p>
                Total: ₹{(ownProposal.totalUpperPaise / 100).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-stone-400">
                Your decision: {ownProposal.decision ?? "Pending"}
              </p>
            </div>
          ) : (
            <p className="text-sm text-stone-400">
              No active proposal yet. Submit constraints, register evidence, and
              propose a solved candidate.
            </p>
          )}

          {(shared?.state === "PLAN_PROPOSED" ||
            shared?.state === "READY_SIM") && (
            <div className="relative z-10 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleConsent("ACCEPT")}
                disabled={busy || !me?.csrf || !ownProposal}
                className="relative z-10 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-emerald-400 disabled:opacity-50"
              >
                Accept Plan (Rev {shared.rev})
              </button>
              <button
                type="button"
                onClick={() => handleConsent("DECLINE")}
                disabled={busy || !me?.csrf || !ownProposal}
                className="relative z-10 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-500/20 disabled:opacity-50"
              >
                Decline
              </button>
              {shared.state === "READY_SIM" && (
                <button
                  type="button"
                  onClick={handleReceipt}
                  disabled={busy || !me?.csrf || !ownProposal}
                  className="relative z-10 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-stone-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  Issue Simulated Receipt
                </button>
              )}
            </div>
          )}

          {receiptRef && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-200">
              Simulated Receipt:{" "}
              <strong className="font-mono">{receiptRef}</strong>
            </div>
          )}
        </div>
      </motion.section>
    </main>
  );
}
