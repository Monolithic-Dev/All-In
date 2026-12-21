"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CheckCircle2, Clock3, UsersRound } from "@/components/ProductIcon";
import { JourneyStateCard } from "@/components/JourneyStateCard";

export default function AgreementPage() {
  const { id } = useParams<{ id: string }>();
  const [ready, setReady] = useState(false);
  useEffect(() => { void fetch(`/api/v1/occasions/${id}/shared`).then((response) => response.json()).then((body) => setReady(body.state === "READY_SIM")); }, [id]);

  return (
    <JourneyStateCard title="Group agreement" eyebrow="Consent · Revision-bound" back={`/o/${id}`}>
      <div className="surface-muted flex items-start gap-4 p-5 sm:p-6">{ready ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]" aria-hidden="true" /> : <Clock3 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--apricot)]" aria-hidden="true" />}<div><p aria-live="polite" className="font-semibold text-[var(--ink)]">{ready ? "Everyone has agreed." : "Waiting for the group to review the current plan."}</p><p className="mt-2 text-sm leading-6 text-[var(--muted)]">{ready ? "The simulated receipt is ready to review." : "Agreement status is intentionally generic. AllIn never exposes who has or has not approved another member’s plan."}</p></div></div>
      <div className="mt-6 flex items-start gap-3 text-sm leading-6 text-[var(--muted)]"><UsersRound className="mt-0.5 h-4 w-4 shrink-0 text-[var(--teal)]" aria-hidden="true" /><p>Every approval is bound to the current revision. If evidence changes, the group must consent again.</p></div>
      {ready && <Link href={`/o/${id}/receipt`} className="btn-primary mt-6 w-fit px-4 py-3">Open simulated receipt</Link>}
    </JourneyStateCard>
  );
}
