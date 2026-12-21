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
import { Check, Copy } from "@/components/ProductIcon";
import { ModeBanner } from "@/components/ModeBanner";
import { OccasionNav } from "@/components/occasion/OccasionNav";
import { pollOccasionState } from "@/lib/apiClient";
import {
  OccasionStateBadge,
  OccasionStateCopy,
} from "@/components/occasion/OccasionState";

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
  sampleRestaurants?: Array<{
    id: string;
    name: string;
    cuisine: string[];
    locality: string;
    rating: number;
    costForTwoPaise: number;
    distanceKm: number;
    offerLabel?: string;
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
  const [inviteCopied, setInviteCopied] = useState(false);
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
      const nextMe = (payload.data ?? payload) as MeView;
      setMe(nextMe);
      if (nextMe.input) {
        setBudgetRupees(Math.round(nextMe.input.budgetPaise / 100));
        setDietaryTag(nextMe.input.acceptedMealTypes.includes("VEGETARIAN") ? "veg" : "any");
        setConstraintsSaved(true);
      }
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
    const controller = new AbortController();
    const stopPolling = pollOccasionState(() => {
      if (document.visibilityState === "visible") return refresh();
    }, { signal: controller.signal });
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    return () => {
      controller.abort();
      stopPolling();
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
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
      setInviteCopied(false);
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyInvite() {
    if (!inviteToken) return;
    await navigator.clipboard.writeText(inviteToken);
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 2200);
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

  if (!shared) {
    return (
      <main className="app-shell max-w-5xl">
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]"
          >
            {error}
          </div>
        )}
        <section className="surface p-6 sm:p-8" aria-busy="true" aria-label="Loading outing workspace">
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <div className="loading-sheen h-3 w-24 rounded" />
              <div className="loading-sheen mt-4 h-9 max-w-sm rounded" />
              <div className="loading-sheen mt-3 h-4 max-w-md rounded" />
            </div>
            <div className="loading-sheen h-8 w-24 rounded-full" />
          </div>
          <p className="mt-8 text-sm text-[var(--muted)]">Loading outing workspace</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div className="loading-sheen h-24 rounded-lg" />
            <div className="loading-sheen h-24 rounded-lg" />
            <div className="loading-sheen h-24 rounded-lg" />
          </div>
        </section>
      </main>
    );
  }

  const isHost = me?.role === "HOST";

  return (
    <main className="app-shell flex min-h-screen max-w-5xl flex-col gap-6">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_28%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_8%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]"
        >
          {error}
        </div>
      )}

      {shared && (
        <motion.section
          initial={{ y: 18 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="surface p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="eyebrow">Private outing workspace</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">
                {shared.title}
              </h1>
              <p className="mt-2 text-sm text-[var(--muted)]">
                {shared.areaLabel} · {shared.rosterSize}/{shared.targetSize} members · personal inputs stay hidden
              </p>
            </div>
            <OccasionStateBadge state={shared.state} />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-4">
            <OccasionStateCopy state={shared.state} />
            <span className="text-xs font-medium text-[var(--muted)]">Updated securely for this group</span>
          </div>

          {isHost ? (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--teal)]">Host actions</p><span className="text-xs text-[var(--muted)]">Only you can move the outing forward.</span></div>
              <div className="mt-3 flex flex-wrap gap-3">
                {shared.state === "COLLECTING" && <button type="button" onClick={handleIssueInvite} disabled={busy || !me?.csrf} className="btn-secondary px-3 py-2 text-xs disabled:opacity-50">Issue invite link</button>}
                {shared.state === "COLLECTING" && <button type="button" onClick={handleFreezeRoster} disabled={busy || !me?.csrf} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">Freeze roster</button>}
                {shared.state === "READY_TO_PLAN" && !batchId && <button type="button" onClick={handleRegisterEvidence} disabled={busy || !me?.csrf} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">Register evidence</button>}
                {batchId && shared.state === "READY_TO_PLAN" && <button type="button" onClick={handleSolve} disabled={busy || !me?.csrf} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">Run the solver</button>}
                {shared.state === "STALE" && <button type="button" onClick={handleRepair} disabled={busy || !me?.csrf} className="btn-danger px-3 py-2 text-xs disabled:opacity-50">Start repair</button>}
                {(shared.state === "PLAN_PROPOSED" || shared.state === "READY_SIM") && <Link href={`/o/${occasionId}/plans`} className="btn-secondary px-3 py-2 text-xs">Review the plan</Link>}
                {shared.state === "READY_SIM" && <button type="button" onClick={handleReceipt} disabled={busy || !me?.csrf || !ownProposal} className="btn-primary px-4 py-2 text-xs disabled:opacity-50">Issue simulated receipt</button>}
              </div>
            </div>
          ) : (
            <div className="mt-5 rounded-xl border border-[var(--line)] bg-[var(--surface-soft)] p-4">
              <p className="text-xs font-semibold uppercase tracking-[.12em] text-[var(--teal)]">Your next step</p>
              <p className="mt-2 text-sm leading-6 text-[var(--muted)]">Add your private constraints. The host can only see that you joined—not your budget, preferences, or assignment.</p>
              <div className="mt-3 flex flex-wrap gap-3"><Link href={`/o/${occasionId}/me`} className="btn-primary px-3 py-2 text-xs">Open private constraints</Link><Link href={`/o/${occasionId}/privacy`} className="btn-ghost px-3 py-2 text-xs">Read the privacy boundary</Link></div>
            </div>
          )}

          {candidates.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {candidates.map((cand) => (
                <div
                  key={cand.candidateId}
                  className="flex items-center justify-between rounded-lg border border-[var(--line)] bg-[var(--surface-soft)] p-3 text-xs text-[var(--ink)]"
                >
                  <div>
                    <span className="font-semibold text-[var(--teal)]">
                      {cand.venueLabel}
                    </span>{" "}
                    · {cand.changeLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePropose(cand.candidateId)}
                    disabled={busy || !me?.csrf}
                    className="btn-primary rounded-lg px-3 py-1.5 text-xs disabled:opacity-50"
                  >
                    Propose candidate
                  </button>
                </div>
              ))}
            </div>
          )}

          {inviteToken && (
            <div className="surface-muted mt-4 flex flex-wrap items-center justify-between gap-3 p-3 text-xs text-[var(--muted)]">
              <div>
                <p className="font-semibold text-[var(--ink)]">One-time invite ready</p>
                <p className="mt-1">Share this token with the people joining the outing.</p>
                <code className="mt-2 block select-all font-mono text-[var(--teal)]">{inviteToken}</code>
              </div>
              <button type="button" onClick={() => void handleCopyInvite()} className="btn-secondary px-3 py-2 text-xs">
                {inviteCopied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {inviteCopied ? "Copied" : "Copy token"}
              </button>
            </div>
          )}
          {batchId && (
            <p className="mt-2 text-xs font-semibold text-[var(--success)]">
              Evidence batch ready
            </p>
          )}
        </motion.section>
      )}

      <div className="space-y-3">
        <OccasionNav occasionId={occasionId} />
        <ModeBanner mode={shared.mode === "LIVE_READ_ONLY" || evidencePreview?.status === "connected" ? "LIVE_READ_ONLY" : "FIXTURE"} />
      </div>

      {evidencePreview && (
        <motion.section
          initial={{ y: 18 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.45, delay: 0.08, ease: "easeOut" }}
          className="surface p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow">Evidence preview</p>
              <h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">
                {evidencePreview.status === "connected" ? "Connected dining options" : "Available dining options"}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {evidencePreview.status === "connected"
                  ? "Swiggy Dineout MCP is connected. Open Discover to browse live venues, menus, and slots."
                  : "Review venues before loading evidence into the planner."}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="status-pill px-3 py-1.5">
                {evidencePreview.status === "connected" ? "Connected · read-only" : "Demo evidence"}
              </span>
              <Link href={`/o/${occasionId}/discover`} className="btn-primary px-3.5 py-2 text-xs">
                Open Discover →
              </Link>
            </div>
          </div>

          {evidencePreview.sampleRestaurants && evidencePreview.sampleRestaurants.length > 0 ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {evidencePreview.sampleRestaurants.slice(0, 3).map((venue) => (
                <Link
                  key={venue.id}
                  href={`/o/${occasionId}/discover`}
                  className="surface-muted flex flex-col justify-between p-4 transition-colors hover:border-[var(--primary)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <p className="line-clamp-1 font-semibold text-[var(--ink)]">{venue.name}</p>
                      <span className="shrink-0 rounded-full bg-[var(--success)] px-2 py-0.5 text-[10px] font-bold text-white">
                        ★ {venue.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-[var(--muted)]">
                      {venue.cuisine.join(", ")} · {venue.locality}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--line)] pt-2.5 text-xs">
                    <span className="font-medium text-[var(--coral)]">{venue.offerLabel ?? `${venue.distanceKm} km`}</span>
                    <span className="font-mono font-semibold text-[var(--teal)]">₹{Math.round(venue.costForTwoPaise / 100)} for two</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            evidencePreview.sampleFacts.filter((fact) => fact.category === "MENU").map((fact) => (
              <div key={String(fact.payload.venueId)} className="surface-muted mt-5 flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold text-[var(--ink)]">{String(fact.payload.venueName ?? "Dining venue")}</p>
                  <p className="mt-1 text-sm text-[var(--muted)]">{String(fact.payload.mealName ?? "Menu option")}</p>
                </div>
                <p className="font-mono text-sm font-semibold text-[var(--teal)]">₹{(Number(fact.payload.basePricePaise ?? 0) / 100).toFixed(0)} / person</p>
              </div>
            ))
          )}
        </motion.section>
      )}

      <motion.section
        initial={{ y: 18 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={{ duration: 0.45, delay: 0.12, ease: "easeOut" }}
        className="grid gap-6 md:grid-cols-2"
      >
        <form
          onSubmit={handleSaveConstraints}
          className="surface flex flex-col gap-4 p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">
              Your private constraints
            </h2>
            <Link
              href={`/o/${occasionId}/me`}
              className="text-xs font-semibold text-[var(--teal)] underline-offset-4 hover:underline"
            >
              Open private settings
            </Link>
          </div>
          <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
            Private max budget (INR)
            <input
              type="number"
              min={50}
              max={10000}
              value={budgetRupees}
              onChange={(e) => setBudgetRupees(Number(e.target.value))}
              className="field-control px-3 py-2 text-sm"
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-semibold text-[var(--ink)]">
            Dietary preference
            <input
              type="text"
              value={dietaryTag}
              onChange={(e) => setDietaryTag(e.target.value)}
              className="field-control px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !me?.csrf}
            className="btn-secondary w-full px-4 py-2.5 text-sm disabled:opacity-50"
          >
            Save private constraints
          </button>
          {(constraintsSaved || me?.input) && (
            <p className="text-xs font-semibold text-[var(--success)]">Constraints saved</p>
          )}
        </form>

        <div className="surface flex flex-col gap-4 p-6">
          <h2 className="text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">
            Your plan response
          </h2>
          {ownProposal ? (
            <div className="surface-muted p-4 text-sm text-[var(--ink)]">
              <p className="font-medium text-[var(--teal)]">
                {ownProposal.venueLabel}
              </p>
              <p>Meal: {ownProposal.ownMealLabel}</p>
              <p>
                Total: ₹{(ownProposal.totalUpperPaise / 100).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Your decision: {ownProposal.decision ?? "Pending"}
              </p>
            </div>
          ) : (
            <p className="text-sm text-stone-400">
              No plan is ready yet. Save your constraints, review the evidence, and the host can prepare options for the group.
            </p>
          )}

          {(shared?.state === "PLAN_PROPOSED" ||
            shared?.state === "READY_SIM") && (
            <div className="relative z-10 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleConsent("ACCEPT")}
                disabled={busy || !me?.csrf || !ownProposal}
                className="btn-primary relative z-10 px-4 py-2 text-xs disabled:opacity-50"
              >
                Accept plan (Rev {shared.rev})
              </button>
              <button
                type="button"
                onClick={() => handleConsent("DECLINE")}
                disabled={busy || !me?.csrf || !ownProposal}
                className="btn-danger relative z-10 px-4 py-2 text-xs disabled:opacity-50"
              >
                Decline
              </button>
            </div>
          )}

          {receiptRef && (
            <div className="rounded-xl border border-[color-mix(in_srgb,var(--success)_30%,var(--line))] bg-[color-mix(in_srgb,var(--success)_8%,var(--surface))] p-4 text-sm text-[var(--success)]">
              Simulated Receipt:{" "}
              <strong className="font-mono">{receiptRef}</strong>
            </div>
          )}
        </div>
      </motion.section>
    </main>
  );
}
