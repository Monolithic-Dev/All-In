"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { JourneyStateCard } from "@/components/JourneyStateCard";
export default function AgreementPage() { const { id } = useParams<{ id: string }>(); const [state, setState] = useState("Loading agreement status…"); useEffect(() => { void fetch(`/api/v1/occasions/${id}/shared`).then((r) => r.json()).then((body) => setState(body.state === "READY_SIM" ? "Everyone has agreed. The simulated receipt is ready." : "Waiting for the group to review the current plan.")); }, [id]); return <JourneyStateCard title="Group agreement" eyebrow="Consent · Revision-bound" back={`/o/${id}`}><p aria-live="polite">{state}</p><p className="mt-4">Agreement status is intentionally generic. AllIn never exposes who has or has not approved another member’s plan.</p></JourneyStateCard>; }
