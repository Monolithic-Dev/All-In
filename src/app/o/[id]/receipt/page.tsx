"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, FileText, TriangleAlert } from "@/components/ProductIcon";

interface Receipt { reference: string; createdAt: string; simulated: boolean; superseded: boolean; reservationMade: boolean; publicSummary: { venueName?: string; slotStartIso?: string; participantCount?: number } }

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void fetch(`/api/v1/occasions/${id}/receipt`).then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error?.message ?? "Receipt unavailable."); setReceipt(body); }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Receipt unavailable.")); }, [id]);

  return (
    <main className="app-shell max-w-4xl py-8 sm:py-12">
      <Link href={`/o/${id}`} className="btn-ghost inline-flex w-fit items-center gap-2 px-2 py-2 text-sm"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Back to outing</Link>
      <section className="surface mt-4 overflow-hidden p-6 sm:p-9">
        <div className="flex flex-wrap items-start justify-between gap-5 border-b border-[var(--line)] pb-6"><div><p className="eyebrow">Receipt · Simulated</p><h1 className="mt-3 text-3xl font-semibold tracking-[-0.06em] text-[var(--ink)] sm:text-4xl">Your group plan</h1></div><span className="status-pill px-3 py-1.5"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />No reservation made</span></div>
        {error ? <p role="alert" className="mt-7 rounded-xl border border-[color-mix(in_srgb,var(--danger)_26%,var(--line))] bg-[color-mix(in_srgb,var(--danger)_7%,var(--surface))] px-4 py-3 text-sm text-[var(--danger)]">{error}</p> : receipt ? <div className="mt-7"><div className="surface-muted grid gap-5 p-5 sm:grid-cols-2 sm:p-6"><div className="sm:col-span-2 flex items-start gap-3"><FileText className="mt-0.5 h-5 w-5 shrink-0 text-[var(--teal)]" aria-hidden="true" /><div><p className="text-sm font-semibold text-[var(--ink)]">A record of the agreed plan</p><p className="mt-1 text-sm leading-6 text-[var(--muted)]">This is an auditable simulation, not a booking confirmation.</p></div></div><div><p className="text-xs text-[var(--muted)]">Reference</p><p className="mt-1 font-mono text-sm font-semibold text-[var(--ink)]">{receipt.reference}</p></div><div><p className="text-xs text-[var(--muted)]">Created</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">{new Date(receipt.createdAt).toLocaleString()}</p></div><div><p className="text-xs text-[var(--muted)]">Venue</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">{receipt.publicSummary.venueName ?? "Selected venue"}</p></div><div><p className="text-xs text-[var(--muted)]">Group</p><p className="mt-1 text-sm font-semibold text-[var(--ink)]">{receipt.publicSummary.participantCount ?? "—"} participants</p></div></div>{receipt.superseded && <p role="status" className="mt-5 flex items-start gap-3 rounded-xl border border-[color-mix(in_srgb,var(--apricot)_35%,var(--line))] bg-[var(--apricot-soft)] px-4 py-3 text-sm text-[var(--ink)]"><TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--apricot)]" aria-hidden="true" />This receipt was superseded because the evidence changed. It is retained for audit only.</p>}<p className="mt-6 text-xs leading-5 text-[var(--muted)]">AllIn did not book a table, charge anyone, or send an external provider write.</p></div> : <p className="mt-7 text-sm text-[var(--muted)]">Loading receipt…</p>}
      </section>
    </main>
  );
}
