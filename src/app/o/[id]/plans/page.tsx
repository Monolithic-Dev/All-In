"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CalendarClock, ChevronRight, MapPin } from "@/components/ProductIcon";
import { JourneyStateCard } from "@/components/JourneyStateCard";

interface ActivePlan { venueName?: string; mealName?: string; slotStartIso?: string; areaLabel?: string }

export default function PlansPage() {
  const { id } = useParams<{ id: string }>();
  const [plan, setPlan] = useState<ActivePlan | null>(null);
  useEffect(() => { void fetch(`/api/v1/occasions/${id}/shared`).then((response) => response.json()).then((body) => setPlan(body.activePlan ?? null)); }, [id]);

  return (
    <JourneyStateCard title="Available plans" eyebrow="Plans · Evidence-backed" back={`/o/${id}`}>
      <p className="max-w-2xl text-sm leading-7">Shared candidates show the group decision, never another member’s budget or private assignment.</p>
      {plan ? <article className="surface-muted mt-7 overflow-hidden"><div className="border-b border-[var(--line)] px-5 py-4 sm:px-6"><p className="eyebrow">Current proposal</p><h2 className="mt-2 text-xl font-semibold tracking-[-0.04em] text-[var(--ink)]">{plan.venueName ?? "Selected venue"}</h2></div><div className="grid gap-4 px-5 py-5 text-sm sm:grid-cols-3 sm:px-6"><div className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" /><span><span className="block text-xs text-[var(--muted)]">Area</span><span className="mt-1 block font-semibold text-[var(--ink)]">{plan.areaLabel ?? "Shared location"}</span></span></div><div className="flex items-start gap-3"><CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" /><span><span className="block text-xs text-[var(--muted)]">Time</span><span className="mt-1 block font-semibold text-[var(--ink)]">{plan.slotStartIso ? new Date(plan.slotStartIso).toLocaleString() : "Time slot pending"}</span></span></div><div><span className="block text-xs text-[var(--muted)]">Meal</span><span className="mt-1 block font-semibold text-[var(--ink)]">{plan.mealName ?? "Meal option"}</span></div></div></article> : <div className="surface-muted mt-7 flex flex-col items-start gap-4 p-6 sm:p-7"><div><p className="text-base font-semibold text-[var(--ink)]">No plan is ready yet.</p><p className="mt-2 max-w-xl text-sm leading-6 text-[var(--muted)]">Add your private constraints and register the shared evidence before the group can compare a plan.</p></div><div className="flex flex-wrap gap-3"><Link href={`/o/${id}/me`} className="btn-primary px-4 py-2.5">Add your constraints <ChevronRight className="h-4 w-4" aria-hidden="true" /></Link><Link href={`/o/${id}/evidence`} className="btn-secondary px-4 py-2.5">Review evidence</Link></div></div>}
    </JourneyStateCard>
  );
}
