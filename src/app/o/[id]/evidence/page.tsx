"use client";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { JourneyStateCard } from "@/components/JourneyStateCard";
export default function EvidencePage() { const { id } = useParams<{ id: string }>(); const [status, setStatus] = useState("Loading evidence status…"); useEffect(() => { void fetch(`/api/v1/occasions/${id}/shared`).then((r) => r.json()).then((body) => setStatus(body.mode === "FIXTURE" ? "Synthetic fixture evidence is available. No external writes are possible." : "Read-only provider evidence is available.")); }, [id]); return <JourneyStateCard title="Review evidence" eyebrow="Evidence · Source-labelled" back={`/o/${id}`}><p aria-live="polite">{status}</p><p className="mt-4">A free inventory slot does not confirm group seating capacity. Rough cost-for-two values are estimates, not guaranteed prices.</p></JourneyStateCard>; }
