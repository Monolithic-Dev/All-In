"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, CircleUserRound, ReceiptText } from "@/components/ProductIcon";
import { JourneyStateCard } from "@/components/JourneyStateCard";

interface Assignment { venueName?: string; mealName?: string; totalCostPaise?: number }

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  useEffect(() => { void fetch(`/api/v1/occasions/${id}/proposal/me`).then((response) => response.json()).then((body) => setAssignment(body.myAssignment ?? null)); }, [id]);

  return (
    <JourneyStateCard title="Review your private breakdown" eyebrow="Review · Only you can see this" back={`/o/${id}`}>
      {assignment ? <article className="surface-muted overflow-hidden"><div className="flex items-center gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6"><CircleUserRound className="h-5 w-5 text-[var(--teal)]" aria-hidden="true" /><div><p className="text-sm font-semibold text-[var(--ink)]">Your private assignment</p><p className="text-xs text-[var(--muted)]">This breakdown is visible only to you.</p></div></div><div className="space-y-4 px-5 py-5 sm:px-6"><div><p className="text-xs text-[var(--muted)]">Venue</p><p className="mt-1 text-lg font-semibold tracking-[-0.03em] text-[var(--ink)]">{assignment.venueName ?? "Selected venue"}</p></div><div><p className="text-xs text-[var(--muted)]">Meal</p><p className="mt-1 font-semibold text-[var(--ink)]">{assignment.mealName ?? "Meal option"}</p></div><div className="flex items-end justify-between border-t border-[var(--line)] pt-4"><span className="text-sm text-[var(--muted)]">Estimated share</span><span className="font-mono text-lg font-semibold text-[var(--ink)]">₹{((assignment.totalCostPaise ?? 0) / 100).toFixed(2)}</span></div></div></article> : <div className="surface-muted flex flex-col items-start gap-4 p-6 sm:p-7"><div className="flex items-center gap-3"><ReceiptText className="h-5 w-5 text-[var(--teal)]" aria-hidden="true" /><p className="font-semibold text-[var(--ink)]">Your assignment is not ready yet.</p></div><p className="max-w-xl text-sm leading-6 text-[var(--muted)]">Once the host proposes a plan, your own estimate will appear here without exposing it to the rest of the group.</p><Link href={`/o/${id}/plans`} className="btn-secondary px-4 py-2.5">View shared plans <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></div>}
      {assignment && <p className="mt-5 text-sm leading-6 text-[var(--muted)]">Use the consent controls in the outing workspace to accept or decline the current revision.</p>}
    </JourneyStateCard>
  );
}
