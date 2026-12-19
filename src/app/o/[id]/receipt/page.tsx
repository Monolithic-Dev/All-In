"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface Receipt { reference: string; createdAt: string; simulated: boolean; superseded: boolean; reservationMade: boolean; publicSummary: { venueName?: string; slotStartIso?: string; participantCount?: number } }

export default function ReceiptPage() {
  const { id } = useParams<{ id: string }>();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { void fetch(`/api/v1/occasions/${id}/receipt`).then(async (r) => { const body = await r.json(); if (!r.ok) throw new Error(body.error?.message ?? "Receipt unavailable."); setReceipt(body); }).catch((e: unknown) => setError(e instanceof Error ? e.message : "Receipt unavailable.")); }, [id]);
  return <main className="mx-auto max-w-2xl px-6 py-12"><Link href={`/o/${id}`} className="text-sm text-amber-600">← Back to outing</Link><section className="mt-8 rounded-3xl border border-emerald-500/30 bg-emerald-50 p-8 dark:bg-emerald-950/20"><p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-300">SIMULATED · No reservation made</p><h1 className="mt-3 text-3xl font-bold text-zinc-900 dark:text-white">Your group plan receipt</h1>{error ? <p role="alert" className="mt-6 text-sm text-red-700 dark:text-red-300">{error}</p> : receipt ? <div className="mt-6 space-y-3 text-sm text-zinc-700 dark:text-zinc-300">{receipt.superseded && <p role="status" className="rounded-xl border border-amber-500/40 bg-amber-100 p-4 font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">This receipt was superseded because the evidence changed. It is retained for audit only; no reservation was made.</p>}<p><span className="font-semibold">Reference:</span> {receipt.reference}</p><p><span className="font-semibold">Venue:</span> {receipt.publicSummary.venueName ?? "Selected venue"}</p><p><span className="font-semibold">Created:</span> {new Date(receipt.createdAt).toLocaleString()}</p><p className="mt-6 rounded-xl bg-white/70 p-4 dark:bg-black/20">AllIn did not book a table, charge anyone, or send an external write.</p></div> : <p className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">Loading receipt…</p>}</section></main>;
}
